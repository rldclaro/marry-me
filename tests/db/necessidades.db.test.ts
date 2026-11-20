// Necessidades e Inclusos (Etapa 11) contra o Postgres REAL (Neon), sempre em transação DESFEITA no final.
// Foco: status COBERTO derivado dos vínculos (e a coluna sincronizada) + isolamento por casamentoId.
import { afterAll, describe, expect, it } from "vitest";
import { Prisma, PrismaClient } from "@prisma/client";
import { getCasamentoAtual, type CasamentoAtual } from "@/server/tenant";
import { criarCasamentoInicial } from "@/server/onboarding";
import { removerContrato } from "@/server/dados/contratos-escrita";
import {
  atualizarIncluso, atualizarNecessidade, criarIncluso, criarNecessidade, listarInclusosDoContrato, listarNecessidades,
  removerIncluso, removerNecessidade, sincronizarStatusNecessidades,
} from "@/server/dados/necessidades";
import { semearNecessidades } from "@/server/necessidades/semear";
import { prepararNecessidades, statusDerivado } from "@/lib/necessidades/progresso";
import { TEMPLATE_NECESSIDADES } from "@/lib/necessidades/template";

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
      { timeout: 45_000, maxWait: 10_000 },
    ),
  ).rejects.toBeInstanceOf(Rollback);
}

async function casal(tx: Tx, rotulo: string) {
  const email = `${rotulo}-${crypto.randomUUID().slice(0, 8)}@necessidades.local`;
  const user = await tx.user.create({ data: { nome: rotulo, email, senhaHash: "x" }, select: { id: true } });
  const r = await criarCasamentoInicial(tx, user.id, { nomeNoivo1: `${rotulo}1`, nomeNoivo2: `${rotulo}2`, dataCasamento: null, orcamentoPlanejado: null });
  if (!r.ok) throw new Error("onboarding falhou");
  return (await getCasamentoAtual({ user: { id: user.id } }, tx))!;
}

const contrato = (tx: Tx, ctx: CasamentoAtual, fornecedor: string) =>
  tx.contrato.create({ data: { casamentoId: ctx.casamentoId, fornecedor, categoria: "ESPACO", valorTotal: new Prisma.Decimal("1000") }, select: { id: true } });

/** Status de cada necessidade: [coluna gravada, derivado dos vínculos] — devem sempre bater. */
async function statusDe(tx: Tx, id: string) {
  const n = await tx.necessidade.findUniqueOrThrow({ where: { id }, select: { status: true, inclusos: { select: { id: true } } } });
  return [n.status, statusDerivado(n)];
}

describe("necessidades e inclusos (Neon, rollback)", () => {
  it("onboarding semeia as 20 necessidades, todas ABERTAS; semear de novo não duplica", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const ctx = await casal(tx, "A");
      const lista = prepararNecessidades(await listarNecessidades(tx, ctx));
      expect(lista.map((n) => n.nome).sort()).toEqual(TEMPLATE_NECESSIDADES.map((n) => n.nome).sort());
      expect(lista.every((n) => n.status === "ABERTO")).toBe(true);
      expect(await semearNecessidades(tx, ctx.casamentoId)).toBe(0);
    });
  });

  it("vincular um incluso COBRE a necessidade; desvincular/remover o item ou o contrato volta a ABERTO", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const ctx = await casal(tx, "A");
      const mesas = (await listarNecessidades(tx, ctx)).find((n) => n.nome === "Mesas e cadeiras")!;
      const espaco = await contrato(tx, ctx, "Espaço Chácara Recanto");

      expect(await criarIncluso(tx, ctx, espaco.id, { descricao: "Mesas para 150", categoria: "ESPACO", quantidade: 15, necessidadeId: mesas.id })).toEqual({ ok: true });
      expect(await statusDe(tx, mesas.id)).toEqual(["COBERTO", "COBERTO"]);
      const lista = prepararNecessidades(await listarNecessidades(tx, ctx));
      expect(lista.find((n) => n.id === mesas.id)!.fornecedores.map((f) => f.fornecedor)).toEqual(["Espaço Chácara Recanto"]);

      // tirar o vínculo → ABERTO
      const [item] = await listarInclusosDoContrato(tx, ctx, espaco.id);
      expect(item).toMatchObject({ descricao: "Mesas para 150", quantidade: 15, necessidade: { nome: "Mesas e cadeiras" } });
      expect(await atualizarIncluso(tx, ctx, item.id, { descricao: "Mesas para 150", categoria: null, quantidade: null, necessidadeId: null })).toEqual({ ok: true });
      expect(await statusDe(tx, mesas.id)).toEqual(["ABERTO", "ABERTO"]);

      // vincular de novo e remover o item → ABERTO
      await atualizarIncluso(tx, ctx, item.id, { descricao: "Mesas", categoria: null, quantidade: null, necessidadeId: mesas.id });
      expect(await statusDe(tx, mesas.id)).toEqual(["COBERTO", "COBERTO"]);
      expect(await removerIncluso(tx, ctx, item.id)).toBe(true);
      expect(await statusDe(tx, mesas.id)).toEqual(["ABERTO", "ABERTO"]);

      // remover o CONTRATO (inclusos vão em cascata) + sincronizar (como faz a action) → ABERTO
      await criarIncluso(tx, ctx, espaco.id, { descricao: "Mesas", categoria: null, quantidade: null, necessidadeId: mesas.id });
      expect(await statusDe(tx, mesas.id)).toEqual(["COBERTO", "COBERTO"]);
      expect(await removerContrato(tx, ctx, espaco.id)).toBe(true);
      await sincronizarStatusNecessidades(tx, ctx);
      expect(await statusDe(tx, mesas.id)).toEqual(["ABERTO", "ABERTO"]);
    });
  });

  it("dois fornecedores cobrindo a mesma necessidade: só volta a ABERTO quando os dois saírem", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const ctx = await casal(tx, "A");
      const { id: som } = await criarNecessidade(tx, ctx, { nome: "Som extra", categoria: "MUSICA" });
      const c1 = await contrato(tx, ctx, "DJ Fulano");
      const c2 = await contrato(tx, ctx, "Espaço");
      await criarIncluso(tx, ctx, c1.id, { descricao: "Caixas", categoria: null, quantidade: null, necessidadeId: som });
      await criarIncluso(tx, ctx, c2.id, { descricao: "Som ambiente", categoria: null, quantidade: null, necessidadeId: som });
      const [i1] = await listarInclusosDoContrato(tx, ctx, c1.id);
      await removerIncluso(tx, ctx, i1.id);
      expect(await statusDe(tx, som)).toEqual(["COBERTO", "COBERTO"]);
      const [i2] = await listarInclusosDoContrato(tx, ctx, c2.id);
      await removerIncluso(tx, ctx, i2.id);
      expect(await statusDe(tx, som)).toEqual(["ABERTO", "ABERTO"]);
    });
  });

  it("remover a necessidade mantém o item no contrato, só sem vínculo", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const ctx = await casal(tx, "A");
      const { id } = await criarNecessidade(tx, ctx, { nome: "Gerador", categoria: null });
      const c = await contrato(tx, ctx, "Espaço");
      await criarIncluso(tx, ctx, c.id, { descricao: "Gerador 50 kVA", categoria: null, quantidade: 1, necessidadeId: id });
      expect(await removerNecessidade(tx, ctx, id)).toBe(true);
      expect(await listarInclusosDoContrato(tx, ctx, c.id)).toMatchObject([{ descricao: "Gerador 50 kVA", necessidadeId: null, necessidade: null }]);
    });
  });

  it("ISOLAMENTO: A não lê, não edita, não remove necessidades/inclusos do B — nem vincula item à necessidade do B", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await casal(tx, "A");
      const B = await casal(tx, "B");
      const necB = (await listarNecessidades(tx, B))[0];
      const necA = (await listarNecessidades(tx, A))[0];
      const contratoA = await contrato(tx, A, "Fornecedor A");
      const contratoB = await contrato(tx, B, "Fornecedor B");
      await criarIncluso(tx, B, contratoB.id, { descricao: "Item do B", categoria: null, quantidade: null, necessidadeId: necB.id });
      const [itemB] = await listarInclusosDoContrato(tx, B, contratoB.id);

      // leitura
      const idsA = new Set((await listarNecessidades(tx, A)).map((n) => n.id));
      expect(idsA.has(necB.id)).toBe(false);
      expect(await listarInclusosDoContrato(tx, A, contratoB.id)).toEqual([]);

      // necessidades do B
      expect(await atualizarNecessidade(tx, A, necB.id, { nome: "invadido", categoria: null })).toBe(false);
      expect(await removerNecessidade(tx, A, necB.id)).toBe(false);

      // inclusos do B
      expect(await criarIncluso(tx, A, contratoB.id, { descricao: "x", categoria: null, quantidade: null, necessidadeId: null })).toEqual({ ok: false, motivo: "CONTRATO_NAO_ENCONTRADO" });
      expect(await atualizarIncluso(tx, A, itemB.id, { descricao: "invadido", categoria: null, quantidade: null, necessidadeId: null })).toEqual({ ok: false, motivo: "ITEM_NAO_ENCONTRADO" });
      expect(await removerIncluso(tx, A, itemB.id)).toBe(false);

      // vínculo cruzado: item do A não pode cobrir necessidade do B
      expect(await criarIncluso(tx, A, contratoA.id, { descricao: "y", categoria: null, quantidade: null, necessidadeId: necB.id })).toEqual({ ok: false, motivo: "NECESSIDADE_NAO_ENCONTRADA" });
      expect(await listarInclusosDoContrato(tx, A, contratoA.id)).toEqual([]);

      // a sincronização do A não mexe no B
      await criarIncluso(tx, A, contratoA.id, { descricao: "z", categoria: null, quantidade: null, necessidadeId: necA.id });
      expect(await tx.necessidade.findUnique({ where: { id: necB.id } })).toMatchObject({ casamentoId: B.casamentoId, nome: necB.nome, status: "COBERTO" });
      expect(await tx.itemIncluso.findUnique({ where: { id: itemB.id } })).toMatchObject({ descricao: "Item do B", necessidadeId: necB.id });
    });
  });
});
