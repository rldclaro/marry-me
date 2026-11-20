// Convidados: leituras e escritas SEMPRE escopadas pelo casamentoId do CasamentoAtual.
// Um id de outro casamento se comporta como "não encontrado": nada é lido nem alterado.
import type { DbClient } from "../db.ts";
import type { CasamentoAtual } from "../tenant.ts";
import type { DadosConvidado } from "../../lib/convidados/formulario.ts";
import type { EntradaCsv } from "../../lib/convidados/csv.ts";
import { separarDuplicados, type Duplicado } from "../../lib/convidados/duplicados.ts";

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

/**
 * Importação (CSV): pula os duplicados (mesmo nome + grupo já na lista, ou repetidos no arquivo) e grava
 * o resto de uma vez, cada um com o casamentoId do contexto. Chame dentro de uma transação (lê e grava).
 */
export async function importarConvidados(
  db: DbClient,
  ctx: CasamentoAtual,
  entradas: ReadonlyArray<EntradaCsv>,
): Promise<{ importados: number; duplicados: Duplicado[] }> {
  if (entradas.length === 0) return { importados: 0, duplicados: [] };
  const existentes = await db.convidado.findMany({ where: { casamentoId: ctx.casamentoId }, select: { nome: true, grupo: true } });
  const { novas, duplicados } = separarDuplicados(entradas, existentes ?? []);
  if (novas.length === 0) return { importados: 0, duplicados };
  const r = await db.convidado.createMany({ data: novas.map((e) => ({ ...e.dados, casamentoId: ctx.casamentoId })) });
  return { importados: r?.count ?? novas.length, duplicados };
}
