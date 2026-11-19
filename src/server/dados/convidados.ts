// Convidados: leituras e escritas SEMPRE escopadas pelo casamentoId do CasamentoAtual.
// Um id de outro casamento se comporta como "não encontrado": nada é lido nem alterado.
import type { DbClient } from "../db.ts";
import type { CasamentoAtual } from "../tenant.ts";
import type { DadosConvidado } from "../../lib/convidados/formulario.ts";

const CAMPOS = {
  id: true,
  nome: true,
  grupo: true,
  quantidade: true,
  status: true,
  mesa: true,
  presente: true,
  observacao: true,
} as const;

export function listarConvidados(db: DbClient, ctx: CasamentoAtual) {
  return db.convidado.findMany({
    where: { casamentoId: ctx.casamentoId },
    select: CAMPOS,
    orderBy: [{ grupo: "asc" }, { nome: "asc" }],
  });
}

export function criarConvidado(db: DbClient, ctx: CasamentoAtual, dados: DadosConvidado) {
  return db.convidado.create({ data: { ...dados, casamentoId: ctx.casamentoId }, select: { id: true } });
}

/** false = não encontrado (ex.: id de outro casamento). */
export async function atualizarConvidado(db: DbClient, ctx: CasamentoAtual, convidadoId: string, dados: DadosConvidado): Promise<boolean> {
  const r = await db.convidado.updateMany({ where: { id: convidadoId, casamentoId: ctx.casamentoId }, data: dados });
  return r.count === 1;
}

/** Remove UM convidado do próprio casamento. false = não encontrado. */
export async function removerConvidado(db: DbClient, ctx: CasamentoAtual, convidadoId: string): Promise<boolean> {
  const r = await db.convidado.deleteMany({ where: { id: convidadoId, casamentoId: ctx.casamentoId } });
  return r.count === 1;
}

/** Importação (CSV): grava todos de uma vez, cada um com o casamentoId do contexto. Retorna quantos entraram. */
export async function importarConvidados(db: DbClient, ctx: CasamentoAtual, lista: ReadonlyArray<DadosConvidado>): Promise<number> {
  if (lista.length === 0) return 0;
  const r = await db.convidado.createMany({ data: lista.map((d) => ({ ...d, casamentoId: ctx.casamentoId })) });
  return r?.count ?? lista.length;
}
