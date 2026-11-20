"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/server/db";
import { exigirCasamentoAtual } from "@/server/tenant";
import { atualizarConvidado, criarConvidado, importarConvidados, removerConvidado } from "@/server/dados/convidados";
import { interpretarConvidadoForm, lerFormConvidado, type CampoConvidado, type ConvidadoFormValores } from "@/lib/convidados/formulario";
import { MAX_BYTES_CSV, interpretarCsvConvidados, type LinhaIgnorada } from "@/lib/convidados/csv";
import type { Duplicado } from "@/lib/convidados/duplicados";

async function contexto() {
  return exigirCasamentoAtual(await auth());
}

function revalidar() {
  revalidatePath("/convidados", "layout"); // lista e página de impressão
}

export type EstadoConvidadoForm =
  | { ok?: false; erros: Partial<Record<CampoConvidado | "_form", string>>; valores: ConvidadoFormValores }
  | { ok: true; quando: number }
  | undefined;

/** Cria (id = null) ou edita um convidado do próprio casamento. */
export async function salvarConvidado(id: string | null, _prev: EstadoConvidadoForm, fd: FormData): Promise<EstadoConvidadoForm> {
  const ctx = await contexto();
  const valores = lerFormConvidado(fd);
  const r = interpretarConvidadoForm(valores);
  if (!r.ok) return { erros: r.erros, valores };

  if (id === null) await criarConvidado(prisma, ctx, r.dados);
  else {
    if (typeof id !== "string" || !(await atualizarConvidado(prisma, ctx, id, r.dados))) {
      return { erros: { _form: "Convidado não encontrado." }, valores };
    }
  }
  revalidar();
  return { ok: true, quando: Date.now() };
}

export async function excluirConvidado(id: string): Promise<void> {
  const ctx = await contexto();
  if (typeof id !== "string") return;
  await removerConvidado(prisma, ctx, id);
  revalidar();
}

export type EstadoImportacao =
  | { erro: string }
  | { importados: number; ignoradas: LinhaIgnorada[]; duplicados: Duplicado[]; vazias: number; quando: number }
  | undefined;

/** Importa um CSV (nome, grupo, quantidade, status). Inválidas e duplicadas (nome + grupo) não entram e são listadas no resumo. */
export async function importarCsv(_prev: EstadoImportacao, fd: FormData): Promise<EstadoImportacao> {
  const ctx = await contexto();
  const arquivo = fd.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Escolha um arquivo .csv." };
  if (arquivo.size > MAX_BYTES_CSV) return { erro: `Arquivo grande demais (máximo de ${MAX_BYTES_CSV / 1024} KB).` };

  const r = interpretarCsvConvidados(await arquivo.text());
  if (!r.ok) return { erro: r.erro };

  const { importados, duplicados } = await prisma.$transaction((tx) => importarConvidados(tx, ctx, r.convidados));
  revalidar();
  return { importados, ignoradas: r.ignoradas, duplicados, vazias: r.vazias, quando: Date.now() };
}
