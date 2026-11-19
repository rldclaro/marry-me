// Tarefas do checklist: leituras e escritas SEMPRE escopadas pelo casamentoId do CasamentoAtual.
// Um id de outro casamento se comporta como "não encontrado": nada é lido nem alterado.
import type { DbClient } from "../db.ts";
import type { CasamentoAtual } from "../tenant.ts";
import type { DadosTarefa } from "../../lib/checklist/formulario.ts";
import type { Fase } from "../../lib/checklist/fases.ts";

export function listarTarefas(db: DbClient, ctx: CasamentoAtual) {
  return db.tarefa.findMany({
    where: { casamentoId: ctx.casamentoId },
    select: { id: true, fase: true, titulo: true, concluida: true, ordem: true },
    orderBy: [{ fase: "asc" }, { ordem: "asc" }],
  });
}

/** Próxima posição livre na fase (vai para o fim da lista). */
async function proximaOrdem(db: DbClient, ctx: CasamentoAtual, fase: Fase): Promise<number> {
  const r = await db.tarefa.aggregate({ where: { casamentoId: ctx.casamentoId, fase }, _max: { ordem: true } });
  const max = r?._max?.ordem;
  return typeof max === "number" ? max + 1 : 0;
}

/** Cria uma tarefa no fim da fase escolhida. */
export async function criarTarefa(db: DbClient, ctx: CasamentoAtual, dados: DadosTarefa) {
  const ordem = await proximaOrdem(db, ctx, dados.fase);
  return db.tarefa.create({
    data: { casamentoId: ctx.casamentoId, fase: dados.fase, titulo: dados.titulo, ordem },
    select: { id: true },
  });
}

/** Edita título e fase. Se a fase mudar, a tarefa vai para o fim da nova fase. false = não encontrada. */
export async function atualizarTarefa(db: DbClient, ctx: CasamentoAtual, tarefaId: string, dados: DadosTarefa): Promise<boolean> {
  const atual = await db.tarefa.findFirst({ where: { id: tarefaId, casamentoId: ctx.casamentoId }, select: { fase: true } });
  if (!atual) return false;
  const ordem = atual.fase !== dados.fase ? await proximaOrdem(db, ctx, dados.fase) : undefined;
  const r = await db.tarefa.updateMany({
    where: { id: tarefaId, casamentoId: ctx.casamentoId },
    data: { titulo: dados.titulo, fase: dados.fase, ...(ordem !== undefined ? { ordem } : {}) },
  });
  return r.count === 1;
}

/** Marca/desmarca como concluída. false = não encontrada (ex.: id de outro casamento). */
export async function marcarTarefa(db: DbClient, ctx: CasamentoAtual, tarefaId: string, concluida: boolean): Promise<boolean> {
  const r = await db.tarefa.updateMany({ where: { id: tarefaId, casamentoId: ctx.casamentoId }, data: { concluida } });
  return r.count === 1;
}

/** Remove UMA tarefa do próprio casamento. false = não encontrada. */
export async function removerTarefa(db: DbClient, ctx: CasamentoAtual, tarefaId: string): Promise<boolean> {
  const r = await db.tarefa.deleteMany({ where: { id: tarefaId, casamentoId: ctx.casamentoId } });
  return r.count === 1;
}
