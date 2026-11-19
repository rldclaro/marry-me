// Visão Geral contra o Postgres REAL (Neon): KPIs corretos e só com dados do MEU casamento.
// Tudo dentro de transação DESFEITA no final.
import { afterAll, describe, expect, it } from "vitest";
import Decimal from "decimal.js";
import { Prisma, PrismaClient } from "@prisma/client";
import { getCasamentoAtual, type CasamentoAtual } from "@/server/tenant";
import { criarContrato, marcarParcela } from "@/server/dados/contratos-escrita";
import { obterContratoComParcelas } from "@/server/dados/contratos";
import { carregarVisaoGeral } from "@/server/visao-geral";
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

async function novoCasamento(tx: Prisma.TransactionClient, orcamento: string | null): Promise<CasamentoAtual> {
  const user = await tx.user.create({
    data: { nome: "Teste", email: `teste-${crypto.randomUUID()}@visao.local`, senhaHash: "x" },
  });
  const c = await tx.casamento.create({ data: { nomeNoivo1: "A", nomeNoivo2: "B", orcamentoPlanejado: orcamento } });
  await tx.membership.create({ data: { userId: user.id, casamentoId: c.id, papel: "OWNER" } });
  return (await getCasamentoAtual({ user: { id: user.id } }, tx))!;
}

const contrato = (fornecedor: string, categoria: DadosContrato["categoria"], total: string, entrada: string, n: number, primeiro: string): DadosContrato => ({
  fornecedor,
  categoria,
  termos: { valorTotal: new Decimal(total), entrada: new Decimal(entrada), numeroParcelas: n, primeiroVencimento: n ? primeiro : null, diaVencimento: null },
});

describe("Visão Geral no Neon (com rollback)", () => {
  it("KPIs corretos e isolados por casamento; alerta de estouro", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await novoCasamento(tx, "30000.00");
      const B = await novoCasamento(tx, null);

      // Casamento A: 22.000 (6.000 entrada + 10×1.600) e 9.000 (3×3.000); paga a 1ª do espaço
      const { id: espaco } = await criarContrato(tx, A, contrato("Espaço", "ESPACO", "22000", "6000", 10, "2026-11-25"));
      await criarContrato(tx, A, contrato("Studio Luz", "FOTOGRAFIA", "9000", "0", 3, "2026-11-20"));
      const p1 = (await obterContratoComParcelas(tx, A, espaco))!.parcelas[0];
      await marcarParcela(tx, A, p1.id, true);

      // Casamento B: um contrato enorme que NÃO pode aparecer na visão de A
      await criarContrato(tx, B, contrato("Outro casal", "ESPACO", "999999", "0", 1, "2026-11-19"));

      const { visao } = await carregarVisaoGeral(tx, A, "2026-11-18");
      expect(visao.fornecedores).toBe(2);
      expect(visao.custoTotal.toFixed(2)).toBe("31000.00");
      expect(visao.pago.toFixed(2)).toBe("7600.00"); // 6.000 entrada + 1.600 parcela paga
      expect(visao.falta.toFixed(2)).toBe("23400.00");
      expect(visao.percentualPago).toBe(24);
      expect(visao.proximo).toMatchObject({ fornecedor: "Studio Luz", vencimento: "2026-11-20", numero: 1 });
      expect(visao.categorias.map((c) => [c.categoria, c.total.toFixed(2)])).toEqual([
        ["ESPACO", "22000.00"],
        ["FOTOGRAFIA", "9000.00"],
      ]);

      // Orçamento 30.000 × real 31.000 → estourado em 1.000
      expect(visao.orcamento?.estourado).toBe(true);
      expect(visao.orcamento?.diferenca.toFixed(2)).toBe("-1000.00");

      // B vê só o seu, e sem orçamento definido
      const vb = (await carregarVisaoGeral(tx, B, "2026-11-18")).visao;
      expect([vb.fornecedores, vb.custoTotal.toFixed(2), vb.orcamento]).toEqual([1, "999999.00", null]);
    });
  });

  it("o rollback funcionou: nenhum dado de teste ficou no banco", async () => {
    expect(await prisma.user.count({ where: { email: { endsWith: "@visao.local" } } })).toBe(0);
  });
});
