"use server";
// Itens inclusos de um contrato (detalhe do contrato → seção "Inclusos").

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/server/db";
import { exigirCasamentoAtual } from "@/server/tenant";
import { atualizarIncluso, criarIncluso, removerIncluso, type ResultadoIncluso } from "@/server/dados/necessidades";
import { interpretarInclusoForm, lerCampos, type CampoIncluso } from "@/lib/necessidades/formulario";

async function contexto() {
  return exigirCasamentoAtual(await auth());
}

const CAMPOS = ["descricao", "categoria", "quantidade", "necessidadeId"] as const;

export type EstadoInclusoForm =
  | { ok?: false; erros: Partial<Record<CampoIncluso | "_form", string>>; valores: Record<(typeof CAMPOS)[number], string> }
  | { ok: true; quando: number }
  | undefined;

const MENSAGEM: Record<Exclude<ResultadoIncluso, { ok: true }>["motivo"], string> = {
  CONTRATO_NAO_ENCONTRADO: "Contrato não encontrado.",
  ITEM_NAO_ENCONTRADO: "Item não encontrado.",
  NECESSIDADE_NAO_ENCONTRADA: "Necessidade não encontrada.",
};

/** Cria (itemId = null) ou edita um item incluso. Vincular a uma necessidade a marca como COBERTA. */
export async function salvarIncluso(
  contratoId: string,
  itemId: string | null,
  _prev: EstadoInclusoForm,
  fd: FormData,
): Promise<EstadoInclusoForm> {
  const ctx = await contexto();
  const valores = lerCampos(fd, CAMPOS);
  const r = interpretarInclusoForm(valores);
  if (!r.ok) return { erros: r.erros, valores };
  if (typeof contratoId !== "string" || (itemId !== null && typeof itemId !== "string")) {
    return { erros: { _form: "Pedido inválido." }, valores };
  }

  const res = await prisma.$transaction((tx) =>
    itemId === null ? criarIncluso(tx, ctx, contratoId, r.dados) : atualizarIncluso(tx, ctx, itemId, r.dados),
  );
  if (!res.ok) return { erros: { _form: MENSAGEM[res.motivo] }, valores };
  revalidatePath("/", "layout");
  return { ok: true, quando: Date.now() };
}

export async function excluirIncluso(itemId: string): Promise<void> {
  const ctx = await contexto();
  if (typeof itemId !== "string") return;
  await prisma.$transaction((tx) => removerIncluso(tx, ctx, itemId));
  revalidatePath("/", "layout");
}
