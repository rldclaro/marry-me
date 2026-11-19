"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/server/db";
import { exigirCasamentoAtual } from "@/server/tenant";
import { atualizarTarefa, criarTarefa, marcarTarefa, removerTarefa } from "@/server/dados/tarefas";
import { interpretarTarefaForm, lerFormTarefa, type CampoTarefa } from "@/lib/checklist/formulario";

export type EstadoTarefaForm =
  | { ok?: false; erros: Partial<Record<CampoTarefa | "_form", string>>; valores: { titulo: string; fase: string } }
  | { ok: true; quando: number }
  | undefined;

async function contexto() {
  return exigirCasamentoAtual(await auth());
}

function revalidar() {
  revalidatePath("/checklist");
}

/** Cria (id = null) ou edita uma tarefa do próprio casamento. */
export async function salvarTarefa(id: string | null, _prev: EstadoTarefaForm, fd: FormData): Promise<EstadoTarefaForm> {
  const ctx = await contexto();
  const valores = lerFormTarefa(fd);
  const r = interpretarTarefaForm(valores);
  if (!r.ok) return { erros: r.erros, valores };

  if (id === null) {
    await criarTarefa(prisma, ctx, r.dados);
  } else {
    if (typeof id !== "string") return { erros: { _form: "Tarefa inválida." }, valores };
    const ok = await prisma.$transaction((tx) => atualizarTarefa(tx, ctx, id, r.dados));
    if (!ok) return { erros: { _form: "Tarefa não encontrada." }, valores };
  }
  revalidar();
  return { ok: true, quando: Date.now() };
}

export async function alternarTarefa(id: string, concluida: boolean): Promise<void> {
  const ctx = await contexto();
  if (typeof id !== "string" || typeof concluida !== "boolean") return;
  await marcarTarefa(prisma, ctx, id, concluida);
  revalidar();
}

export async function excluirTarefa(id: string): Promise<void> {
  const ctx = await contexto();
  if (typeof id !== "string") return;
  await removerTarefa(prisma, ctx, id);
  revalidar();
}
