// CRUD de contratos + parcelas contra o Postgres REAL (Neon), dentro de transação DESFEITA no final.
import { afterAll, describe, expect, it } from "vitest";
import Decimal from "decimal.js";
import { Prisma, PrismaClient } from "@prisma/client";
import { getCasamentoAtual, type CasamentoAtual } from "@/server/tenant";
import { obterContratoComParcelas } from "@/server/dados/contratos";
import { atualizarContrato, criarContrato, marcarParcela, removerContrato } from "@/server/dados/contratos-escrita";
import type { DadosContrato } from "@/lib/contratos/formulario";

const prisma = new PrismaClient();
afterAll(() => prisma.$disconnect());

class Rollback extends Error {}
async function emTransacaoDesfeita(fn: (tx: Prisma.TransactionClient) => Promise<void>) {
  await expect(
    prisma.$transaction(
      async (tx) => {
        await fn(tx);
        throw new Rollback();
      },
      { timeout: 30_000, maxWait: 10_000 },
    ),
  ).rejects.toBeInstanceOf(Rollback);
}

async function novoCasamento(tx: Prisma.TransactionClient, rotulo: string): Promise<CasamentoAtual> {
  const user = await tx.user.create({
    data: { nome: rotulo, email: `teste-${rotulo}-${crypto.randomUUID()}@contratos.local`, senhaHash: "x" },
  });
  const c = await tx.casamento.create({ data: { nomeNoivo1: "A", nomeNoivo2: "B" } });
  await tx.membership.create({ data: { userId: user.id, casamentoId: c.id, papel: "OWNER" } });
  return (await getCasamentoAtual({ user: { id: user.id } }, tx))!;
}

const dados = (t: Partial<DadosContrato["termos"]> = {}): DadosContrato => ({
  fornecedor: "Buffet Teste",
  categoria: "ALIMENTACAO",
  termos: {
    valorTotal: new Decimal("1000.00"),
    entrada: new Decimal("100.00"),
    numeroParcelas: 3,
    primeiroVencimento: "2027-01-31",
    diaVencimento: null,
    ...t,
  },
});

async function somaNoBanco(tx: Prisma.TransactionClient, contratoId: string) {
  const r = await tx.parcela.aggregate({ where: { contratoId }, _sum: { valor: true }, _count: true });
  return { soma: r._sum.valor?.toString() ?? "0", n: r._count };
}

describe("contratos no Neon (com rollback)", () => {
  it("criar: grava contrato + N parcelas e entrada + Σparcelas = valorTotal (SUM do Postgres)", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await novoCasamento(tx, "A");
      const { id } = await criarContrato(tx, A, dados());
      const c = await obterContratoComParcelas(tx, A, id);

      expect(c?.casamentoId).toBe(A.casamentoId);
      expect(c?.parcelas.map((p) => p.valor.toFixed(2))).toEqual(["300.00", "300.00", "300.00"]);
      expect(c?.parcelas.map((p) => p.vencimento.toISOString().slice(0, 10))).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);

      const { soma, n } = await somaNoBanco(tx, id);
      expect(n).toBe(3);
      expect(new Prisma.Decimal(soma).plus(c!.entrada).equals(c!.valorTotal)).toBe(true);
    });
  });

  it("criar com arredondamento: 1.000,00 sem entrada em 3× → soma exata no banco", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await novoCasamento(tx, "A");
      const { id } = await criarContrato(tx, A, dados({ entrada: new Decimal("0") }));
      const c = await obterContratoComParcelas(tx, A, id);
      expect(c?.parcelas.map((p) => p.valor.toFixed(2))).toEqual(["333.34", "333.33", "333.33"]);
      expect((await somaNoBanco(tx, id)).soma).toBe("1000");
    });
  });

  it("outro casamento NÃO consegue editar, pagar nem remover", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await novoCasamento(tx, "A");
      const B = await novoCasamento(tx, "B");
      const { id } = await criarContrato(tx, A, dados());
      const parcelaId = (await obterContratoComParcelas(tx, A, id))!.parcelas[0].id;

      expect(await obterContratoComParcelas(tx, B, id)).toBeNull();
      expect(await atualizarContrato(tx, B, id, { ...dados(), fornecedor: "Hackeado" })).toEqual({ ok: false, motivo: "NAO_ENCONTRADO" });
      expect(await marcarParcela(tx, B, parcelaId, true)).toBe(false);
      expect(await removerContrato(tx, B, id)).toBe(false);

      const intacto = await obterContratoComParcelas(tx, A, id);
      expect(intacto?.fornecedor).toBe("Buffet Teste");
      expect(intacto?.parcelas.every((p) => !p.pago)).toBe(true);
    });
  });

  it("marcar/desmarcar pago grava e limpa dataPagamento", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await novoCasamento(tx, "A");
      const { id } = await criarContrato(tx, A, dados());
      const p = (await obterContratoComParcelas(tx, A, id))!.parcelas[0];
      const quando = new Date("2026-11-19T15:30:00Z");

      expect(await marcarParcela(tx, A, p.id, true, quando)).toBe(true);
      let atual = await tx.parcela.findUniqueOrThrow({ where: { id: p.id } });
      expect([atual.pago, atual.dataPagamento?.toISOString()]).toEqual([true, quando.toISOString()]);

      expect(await marcarParcela(tx, A, p.id, false)).toBe(true);
      atual = await tx.parcela.findUniqueOrThrow({ where: { id: p.id } });
      expect([atual.pago, atual.dataPagamento]).toEqual([false, null]);
    });
  });

  it("editar termos: regera sem pagamento; bloqueia com pagamento; nome sempre pode", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await novoCasamento(tx, "A");
      const { id } = await criarContrato(tx, A, dados());

      // Sem pagamento → regera (3 → 5 parcelas), soma continua exata
      expect(await atualizarContrato(tx, A, id, dados({ numeroParcelas: 5 }))).toEqual({ ok: true, parcelasRegeradas: true });
      expect(await somaNoBanco(tx, id)).toEqual({ soma: "900", n: 5 });

      // Com pagamento → termos bloqueados
      const p1 = (await obterContratoComParcelas(tx, A, id))!.parcelas[0];
      await marcarParcela(tx, A, p1.id, true);
      expect(await atualizarContrato(tx, A, id, dados({ numeroParcelas: 2 }))).toEqual({ ok: false, motivo: "TERMOS_COM_PAGAMENTO" });
      expect((await somaNoBanco(tx, id)).n).toBe(5);

      // …mas nome/categoria mudam, e a parcela paga continua paga
      expect(await atualizarContrato(tx, A, id, { ...dados({ numeroParcelas: 5 }), fornecedor: "Buffet Renomeado", categoria: "OUTROS" })).toEqual({
        ok: true,
        parcelasRegeradas: false,
      });
      const depois = await obterContratoComParcelas(tx, A, id);
      expect([depois?.fornecedor, depois?.categoria, depois?.parcelas[0].pago]).toEqual(["Buffet Renomeado", "OUTROS", true]);
    });
  });

  it("remover apaga o contrato e suas parcelas (cascata)", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await novoCasamento(tx, "A");
      const { id } = await criarContrato(tx, A, dados());
      expect(await removerContrato(tx, A, id)).toBe(true);
      expect(await obterContratoComParcelas(tx, A, id)).toBeNull();
      expect(await tx.parcela.count({ where: { contratoId: id } })).toBe(0);
    });
  });

  it("o rollback funcionou: nenhum dado de teste ficou no banco", async () => {
    expect(await prisma.user.count({ where: { email: { endsWith: "@contratos.local" } } })).toBe(0);
    expect(await prisma.contrato.count({ where: { fornecedor: { startsWith: "Buffet Teste" } } })).toBe(0);
  });
});
