// Convidados (Etapa 10) contra o Postgres REAL (Neon), sempre dentro de transação DESFEITA no final.
// Foco: isolamento por casamentoId (inclusive na importação de CSV) e o custo por pessoa com contratos reais.
import { afterAll, describe, expect, it } from "vitest";
import { Prisma, PrismaClient } from "@prisma/client";
import { getCasamentoAtual } from "@/server/tenant";
import { criarCasamentoInicial } from "@/server/onboarding";
import { atualizarConvidado, criarConvidado, importarConvidados, listarConvidados, removerConvidado } from "@/server/dados/convidados";
import { carregarConvidados } from "@/server/convidados";
import { interpretarCsvConvidados } from "@/lib/convidados/csv";
import type { DadosConvidado } from "@/lib/convidados/formulario";

const prisma = new PrismaClient();
afterAll(() => prisma.$disconnect());

type Tx = Prisma.TransactionClient;
class Rollback extends Error {}
async function emTransacaoDesfeita(fn: (tx: Tx) => Promise<void>) {
  await expect(
    prisma.$transaction(
      async (tx) => {
        await fn(tx);
        throw new Rollback();
      },
      { timeout: 40_000, maxWait: 10_000 },
    ),
  ).rejects.toBeInstanceOf(Rollback);
}

async function casal(tx: Tx, rotulo: string) {
  const email = `${rotulo}-${crypto.randomUUID().slice(0, 8)}@convidados.local`;
  const user = await tx.user.create({ data: { nome: rotulo, email, senhaHash: "x" }, select: { id: true } });
  const r = await criarCasamentoInicial(tx, user.id, { nomeNoivo1: `${rotulo}1`, nomeNoivo2: `${rotulo}2`, dataCasamento: null, orcamentoPlanejado: null });
  if (!r.ok) throw new Error("onboarding falhou");
  return (await getCasamentoAtual({ user: { id: user.id } }, tx))!;
}

const dados = (nome: string, grupo: string, quantidade = 1, status: DadosConvidado["status"] = "PENDENTE"): DadosConvidado => ({
  nome, grupo, quantidade, status, mesa: null, observacao: null, presente: false,
});

describe("convidados (Neon, rollback)", () => {
  it("criar com os padrões, editar (RSVP, mesa, check-in) e remover no próprio casamento", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const ctx = await casal(tx, "A");
      const { id } = await criarConvidado(tx, ctx, dados("Família Silva", "Pais da noiva", 4));
      expect(await listarConvidados(tx, ctx)).toEqual([
        { id, nome: "Família Silva", grupo: "Pais da noiva", quantidade: 4, status: "PENDENTE", mesa: null, presente: false, observacao: null },
      ]);
      // padrões do banco: quantidade 1, PENDENTE, não presente
      const cru = await tx.convidado.create({ data: { casamentoId: ctx.casamentoId, nome: "Só nome", grupo: "X" } });
      expect(cru).toMatchObject({ quantidade: 1, status: "PENDENTE", presente: false, mesa: null, observacao: null });

      expect(await atualizarConvidado(tx, ctx, id, { ...dados("Família Silva", "Pais da noiva", 4, "CONFIRMADO"), mesa: "12", presente: true })).toBe(true);
      expect((await listarConvidados(tx, ctx)).find((x) => x.id === id)).toMatchObject({ status: "CONFIRMADO", mesa: "12", presente: true });

      expect(await removerConvidado(tx, ctx, id)).toBe(true);
      expect((await listarConvidados(tx, ctx)).map((x) => x.id)).toEqual([cru.id]);
    });
  });

  it("importar CSV grava tudo no casamento do CONTEXTO e o custo por pessoa usa só os contratos dele", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await casal(tx, "A");
      const B = await casal(tx, "B");
      await tx.contrato.create({ data: { casamentoId: A.casamentoId, fornecedor: "Buffet A", categoria: "ALIMENTACAO", valorTotal: new Prisma.Decimal("10000") } });
      await tx.contrato.create({ data: { casamentoId: B.casamentoId, fornecedor: "Buffet B", categoria: "ALIMENTACAO", valorTotal: new Prisma.Decimal("99999") } });

      const csv = interpretarCsvConvidados("nome;grupo;quantidade;status\nAna;Amigos;2;confirmado\n;Amigos;1;\nBia;Família;3;\n");
      if (!csv.ok) throw new Error(csv.erro);
      expect(csv.ignoradas).toHaveLength(1);
      expect(await importarConvidados(tx, A, csv.convidados)).toEqual({ importados: 2, duplicados: [] });

      const { resumo } = await carregarConvidados(tx, A);
      expect(resumo).toMatchObject({ pessoas: 5, confirmados: 2 });
      expect(resumo.custoTotal.toFixed(2)).toBe("10000.00"); // NÃO soma o contrato do B
      expect(resumo.custoPorPessoa?.toFixed(2)).toBe("2000.00");
      expect(resumo.custoPorConfirmado?.toFixed(2)).toBe("5000.00");
      expect(resumo.grupos.map((g) => [g.grupo, g.pessoas, g.valor?.toFixed(2)])).toEqual([
        ["Família", 3, "6000.00"],
        ["Amigos", 2, "4000.00"],
      ]);

      expect(await listarConvidados(tx, B)).toEqual([]);
      expect(await tx.convidado.count({ where: { casamentoId: B.casamentoId } })).toBe(0);
    });
  });

  it("importar o MESMO arquivo de novo não duplica; um nome+grupo do OUTRO casamento não conta como duplicado", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await casal(tx, "A");
      const B = await casal(tx, "B");
      await criarConvidado(tx, B, dados("Ana", "Amigos"));
      const csv = interpretarCsvConvidados("nome,grupo\nAna,Amigos\nBia,Amigos\nbia,AMIGOS\n");
      if (!csv.ok) throw new Error(csv.erro);

      const primeira = await importarConvidados(tx, A, csv.convidados);
      expect(primeira.importados).toBe(2); // Ana do B não bloqueia a Ana do A
      expect(primeira.duplicados).toEqual([{ linha: 4, nome: "bia", grupo: "AMIGOS", motivo: "repetido-no-arquivo" }]);

      const segunda = await importarConvidados(tx, A, csv.convidados);
      expect(segunda.importados).toBe(0);
      expect(segunda.duplicados.map((d) => d.motivo)).toEqual(["ja-na-lista", "ja-na-lista", "ja-na-lista"]);
      expect((await listarConvidados(tx, A)).map((c) => c.nome).sort()).toEqual(["Ana", "Bia"]);
    });
  });

  it("ISOLAMENTO: o casamento A não lê, não edita e não remove convidados do B", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await casal(tx, "A");
      const B = await casal(tx, "B");
      await criarConvidado(tx, A, dados("Do A", "Amigos"));
      const doB = await criarConvidado(tx, B, dados("Do B", "Família", 2));

      expect((await listarConvidados(tx, A)).map((x) => x.nome)).toEqual(["Do A"]);
      expect(await atualizarConvidado(tx, A, doB.id, dados("invadido", "X", 9, "RECUSADO"))).toBe(false);
      expect(await removerConvidado(tx, A, doB.id)).toBe(false);
      expect(await tx.convidado.findUnique({ where: { id: doB.id } })).toMatchObject({
        casamentoId: B.casamentoId,
        nome: "Do B",
        quantidade: 2,
        status: "PENDENTE",
      });
      expect((await listarConvidados(tx, B)).map((x) => x.nome)).toEqual(["Do B"]);
    });
  });
});
