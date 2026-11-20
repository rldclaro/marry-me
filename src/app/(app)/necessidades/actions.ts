"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/server/db";
import { exigirCasamentoAtual } from "@/server/tenant";
import { atualizarNecessidade, criarNecessidade, removerNecessidade } from "@/server/dados/necessidades";
import { interpretarNecessidadeForm, lerCampos, type CampoNecessidade } from "@/lib/necessidades/formulario";

async function contexto() {
  return exigirCasamentoAtual(await auth());
}

export type EstadoNecessidadeForm =
  | { ok?: false; erros: Partial<Record<CampoNecessidade | "_form", string>>; valores: { nome: string; categoria: string } }
  | { ok: true; quando: number }
  | undefined;

/** Cria (id = null) ou edita uma necessidade do próprio casamento. */
export async function salvarNecessidade(id: string | null, _prev: EstadoNecessidadeForm, fd: FormData): Promise<EstadoNecessidadeForm> {
  const ctx = await contexto();
  const valores = lerCampos(fd, ["nome", "categoria"] as const);
  const r = interpretarNecessidadeForm(valores);
  if (!r.ok) return { erros: r.erros, valores };

  if (id === null) await criarNecessidade(prisma, ctx, r.dados);
  else if (typeof id !== "string" || !(await atualizarNecessidade(prisma, ctx, id, r.dados))) {
    return { erros: { _form: "Necessidade não encontrada." }, valores };
  }
  revalidatePath("/", "layout"); // aparece em /necessidades e no detalhe dos contratos
  return { ok: true, quando: Date.now() };
}

export async function excluirNecessidade(id: string): Promise<void> {
  const ctx = await contexto();
  if (typeof id !== "string") return;
  await removerNecessidade(prisma, ctx, id);
  revalidatePath("/", "layout");
}
