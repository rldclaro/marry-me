// Isolamento por casamentoId contra o Postgres REAL (Neon).
// Tudo roda dentro de UMA transação que é sempre desfeita (rollback) no final:
// nenhum dado fica gravado e nada é apagado.
import { afterAll, describe, expect, it } from "vitest";
import { Prisma, PrismaClient } from "@prisma/client";
import { getCasamentoAtual } from "@/server/tenant";
import { listarMembros, obterCasamento } from "@/server/dados/casamento";
import { listarContratos, listarParcelas, obterContrato, obterParcela } from "@/server/dados/contratos";

const prisma = new PrismaClient();
afterAll(() => prisma.$disconnect());

class Rollback extends Error {}

/** Executa `fn` numa transação e desfaz tudo ao final (mesmo se passar). */
async function emTransacaoDesfeita(fn: (tx: Prisma.TransactionClient) => Promise<void>) {
  await expect(
    prisma.$transaction(
      async (tx) => {
        await fn(tx);
        throw new Rollback();
      },
      { timeout: 25_000, maxWait: 10_000 },
    ),
  ).rejects.toBeInstanceOf(Rollback);
}

async function criarCasamento(tx: Prisma.TransactionClient, rotulo: string) {
  const sufixo = `${rotulo}-${crypto.randomUUID()}`;
  const user = await tx.user.create({
    data: { nome: `User ${rotulo}`, email: `teste-${sufixo}@isolamento.local`, senhaHash: "x" },
  });
  const casamento = await tx.casamento.create({ data: { nomeNoivo1: `A ${rotulo}`, nomeNoivo2: `B ${rotulo}` } });
  await tx.membership.create({ data: { userId: user.id, casamentoId: casamento.id, papel: "OWNER" } });
  const contrato = await tx.contrato.create({
    data: {
      casamentoId: casamento.id,
      fornecedor: `Fornecedor ${rotulo}`,
      categoria: "ESPACO",
      valorTotal: new Prisma.Decimal("1000.00"),
      parcelas: {
        create: [{ numero: 1, valor: new Prisma.Decimal("1000.00"), vencimento: new Date("2027-01-10") }],
      },
    },
    include: { parcelas: true },
  });
  return { user, casamento, contrato, parcela: contrato.parcelas[0] };
}

describe("isolamento por casamentoId (Neon, com rollback)", () => {
  it("usuário do casamento A só enxerga dados do A", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await criarCasamento(tx, "A");
      const B = await criarCasamento(tx, "B");

      const ctxA = await getCasamentoAtual({ user: { id: A.user.id } }, tx);
      expect(ctxA?.casamentoId).toBe(A.casamento.id);
      if (!ctxA) return;

      // Casamento e membros
      expect((await obterCasamento(tx, ctxA))?.id).toBe(A.casamento.id);
      expect((await listarMembros(tx, ctxA)).map((m) => m.user.id)).toEqual([A.user.id]);

      // Contratos: listagem só do A; buscar o do B por id → null
      expect((await listarContratos(tx, ctxA)).map((c) => c.id)).toEqual([A.contrato.id]);
      expect(await obterContrato(tx, ctxA, A.contrato.id)).not.toBeNull();
      expect(await obterContrato(tx, ctxA, B.contrato.id)).toBeNull();

      // Parcelas: idem, inclusive filtrando pelo contrato do outro casamento
      expect((await listarParcelas(tx, ctxA)).map((p) => p.id)).toEqual([A.parcela.id]);
      expect(await listarParcelas(tx, ctxA, { contratoId: B.contrato.id })).toEqual([]);
      expect(await obterParcela(tx, ctxA, A.parcela.id)).not.toBeNull();
      expect(await obterParcela(tx, ctxA, B.parcela.id)).toBeNull();

      // Simetria: B também não vê A
      const ctxB = await getCasamentoAtual({ user: { id: B.user.id } }, tx);
      expect((await listarContratos(tx, ctxB!)).map((c) => c.id)).toEqual([B.contrato.id]);
      expect(await obterParcela(tx, ctxB!, A.parcela.id)).toBeNull();
    });
  });

  it("usuário sem membership não recebe contexto", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const solto = await tx.user.create({
        data: { nome: "Sem casamento", email: `teste-solto-${crypto.randomUUID()}@isolamento.local`, senhaHash: "x" },
      });
      expect(await getCasamentoAtual({ user: { id: solto.id } }, tx)).toBeNull();
    });
  });

  it("o rollback funcionou: nenhum dado de teste ficou no banco", async () => {
    const sobras = await prisma.user.count({ where: { email: { endsWith: "@isolamento.local" } } });
    expect(sobras).toBe(0);
  });
});
