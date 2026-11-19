// Semeia o template padrão do checklist num casamento.
// - Onboarding: chamado na MESMA transação que cria o casamento (antes de existir um CasamentoAtual).
// - Casamentos já existentes: `npm run checklist:popular` (prisma/popular-checklist.ts).
//
// Garantias: não destrutivo (só cria) e idempotente: casamento que já tem QUALQUER tarefa fica
// como está, para nunca duplicar o template nem mexer no que o casal já editou.
import type { PrismaClient } from "@prisma/client";
import type { DbClient } from "../db.ts";
import { tarefasDoTemplate } from "../../lib/checklist/template.ts";

/** Cria as tarefas do template se o casamento ainda não tem nenhuma. Retorna quantas criou. */
export async function semearChecklist(db: DbClient, casamentoId: string): Promise<number> {
  const existentes = await db.tarefa.count({ where: { casamentoId } });
  if (typeof existentes === "number" && existentes > 0) return 0;
  const tarefas = tarefasDoTemplate().map((t) => ({ ...t, casamentoId }));
  const r = await db.tarefa.createMany({ data: tarefas });
  return r?.count ?? tarefas.length;
}

export type ResultadoPopular = { casamentos: number; tarefasCriadas: number };

/**
 * Popula os casamentos que ainda não têm nenhuma tarefa (um a um, cada um na sua transação).
 * `seco = true` só conta, sem gravar nada.
 */
export async function popularCasamentosSemChecklist(
  db: Pick<PrismaClient, "casamento" | "$transaction">,
  { seco = false }: { seco?: boolean } = {},
): Promise<ResultadoPopular> {
  const alvos = await db.casamento.findMany({ where: { tarefas: { none: {} } }, select: { id: true } });
  let tarefasCriadas = 0;
  for (const c of alvos) {
    if (seco) tarefasCriadas += tarefasDoTemplate().length;
    else tarefasCriadas += await db.$transaction((tx) => semearChecklist(tx, c.id));
  }
  return { casamentos: alvos.length, tarefasCriadas };
}
