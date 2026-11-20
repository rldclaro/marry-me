// Necessidades e itens inclusos: leituras e escritas SEMPRE escopadas pelo casamentoId do CasamentoAtual.
//
// - Necessidade tem casamentoId próprio.
// - ItemIncluso pertence a um Contrato: o escopo é `contrato: { casamentoId }`.
// - Vincular um item a uma necessidade exige que AMBOS sejam do mesmo casamento (conferido aqui).
// - O status (ABERTO/COBERTO) é derivado dos vínculos; a coluna é ressincronizada depois de
//   toda escrita que muda vínculos. Chame as escritas de itens dentro de uma transação.
import type { DbClient } from "../db.ts";
import type { CasamentoAtual } from "../tenant.ts";
import type { DadosIncluso, DadosNecessidade } from "../../lib/necessidades/formulario.ts";

// ── Necessidades ───────────────────────────────────────────────────────────────────────

/** Com os inclusos vinculados e o fornecedor de cada um (para "Incluso: [Fornecedor]"). */
export function listarNecessidades(db: DbClient, ctx: CasamentoAtual) {
  return db.necessidade.findMany({
    where: { casamentoId: ctx.casamentoId },
    select: {
      id: true,
      nome: true,
      categoria: true,
      inclusos: {
        where: { contrato: { casamentoId: ctx.casamentoId } },
        select: { contrato: { select: { id: true, fornecedor: true } } },
      },
    },
    orderBy: { nome: "asc" },
  });
}

export function criarNecessidade(db: DbClient, ctx: CasamentoAtual, dados: DadosNecessidade) {
  return db.necessidade.create({ data: { casamentoId: ctx.casamentoId, nome: dados.nome, categoria: dados.categoria }, select: { id: true } });
}

/** false = não encontrada (ex.: id de outro casamento). */
export async function atualizarNecessidade(db: DbClient, ctx: CasamentoAtual, id: string, dados: DadosNecessidade): Promise<boolean> {
  const r = await db.necessidade.updateMany({ where: { id, casamentoId: ctx.casamentoId }, data: { nome: dados.nome, categoria: dados.categoria } });
  return r.count === 1;
}

/** Remove a necessidade; os itens que a cobriam continuam no contrato, só perdem o vínculo (FK SetNull). */
export async function removerNecessidade(db: DbClient, ctx: CasamentoAtual, id: string): Promise<boolean> {
  const r = await db.necessidade.deleteMany({ where: { id, casamentoId: ctx.casamentoId } });
  return r.count === 1;
}

/** Recalcula a coluna `status` de TODAS as necessidades do casamento a partir dos vínculos. */
export async function sincronizarStatusNecessidades(db: DbClient, ctx: CasamentoAtual): Promise<void> {
  await db.necessidade.updateMany({
    where: { casamentoId: ctx.casamentoId, status: "ABERTO", inclusos: { some: {} } },
    data: { status: "COBERTO" },
  });
  await db.necessidade.updateMany({
    where: { casamentoId: ctx.casamentoId, status: "COBERTO", inclusos: { none: {} } },
    data: { status: "ABERTO" },
  });
}

// ── Itens inclusos ─────────────────────────────────────────────────────────────────────

export function listarInclusosDoContrato(db: DbClient, ctx: CasamentoAtual, contratoId: string) {
  return db.itemIncluso.findMany({
    where: { contratoId, contrato: { casamentoId: ctx.casamentoId } },
    select: { id: true, descricao: true, categoria: true, quantidade: true, necessidadeId: true, necessidade: { select: { nome: true } } },
    orderBy: { descricao: "asc" },
  });
}

export type ResultadoIncluso = { ok: true } | { ok: false; motivo: "CONTRATO_NAO_ENCONTRADO" | "ITEM_NAO_ENCONTRADO" | "NECESSIDADE_NAO_ENCONTRADA" };

/** A necessidade escolhida é do MESMO casamento? (null = sem vínculo, sempre válido) */
async function necessidadeValida(db: DbClient, ctx: CasamentoAtual, necessidadeId: string | null): Promise<boolean> {
  if (necessidadeId === null) return true;
  return (await db.necessidade.findFirst({ where: { id: necessidadeId, casamentoId: ctx.casamentoId }, select: { id: true } })) !== null;
}

export async function criarIncluso(db: DbClient, ctx: CasamentoAtual, contratoId: string, dados: DadosIncluso): Promise<ResultadoIncluso> {
  const contrato = await db.contrato.findFirst({ where: { id: contratoId, casamentoId: ctx.casamentoId }, select: { id: true } });
  if (!contrato) return { ok: false, motivo: "CONTRATO_NAO_ENCONTRADO" };
  if (!(await necessidadeValida(db, ctx, dados.necessidadeId))) return { ok: false, motivo: "NECESSIDADE_NAO_ENCONTRADA" };
  await db.itemIncluso.create({ data: { ...dados, contratoId: contrato.id }, select: { id: true } });
  await sincronizarStatusNecessidades(db, ctx);
  return { ok: true };
}

export async function atualizarIncluso(db: DbClient, ctx: CasamentoAtual, itemId: string, dados: DadosIncluso): Promise<ResultadoIncluso> {
  if (!(await necessidadeValida(db, ctx, dados.necessidadeId))) return { ok: false, motivo: "NECESSIDADE_NAO_ENCONTRADA" };
  const r = await db.itemIncluso.updateMany({ where: { id: itemId, contrato: { casamentoId: ctx.casamentoId } }, data: dados });
  if (r.count !== 1) return { ok: false, motivo: "ITEM_NAO_ENCONTRADO" };
  await sincronizarStatusNecessidades(db, ctx);
  return { ok: true };
}

export async function removerIncluso(db: DbClient, ctx: CasamentoAtual, itemId: string): Promise<boolean> {
  const r = await db.itemIncluso.deleteMany({ where: { id: itemId, contrato: { casamentoId: ctx.casamentoId } } });
  if (r.count !== 1) return false;
  await sincronizarStatusNecessidades(db, ctx);
  return true;
}
