"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/server/db";
import { exigirCasamentoAtual } from "@/server/tenant";
import { atualizarCasamento, definirTema } from "@/server/dados/casamento";
import { cancelarConvite, criarConvite } from "@/server/dados/convites";
import { interpretarCasamentoForm, lerFormCasamento, type EstadoCasamentoForm } from "@/lib/casamento-form";
import { emailSchema } from "@/lib/validacao/auth";
import { ehTema } from "@/lib/temas";

async function contexto() {
  return exigirCasamentoAtual(await auth());
}

export async function salvarCasamento(_prev: EstadoCasamentoForm, fd: FormData): Promise<EstadoCasamentoForm> {
  const ctx = await contexto();
  const valores = lerFormCasamento(fd);
  const r = interpretarCasamentoForm(valores);
  if (!r.ok) return { erros: r.erros, valores };
  await atualizarCasamento(prisma, ctx, r.dados);
  revalidatePath("/", "layout");
  redirect("/configuracoes");
}

export async function escolherTema(tema: string): Promise<void> {
  const ctx = await contexto();
  if (!ehTema(tema)) return;
  await definirTema(prisma, ctx, tema);
  revalidatePath("/", "layout");
}

export type EstadoConvite =
  | { erro?: string; email?: string; convite?: { token: string; email: string; expiraEm: string } }
  | undefined;

const MENSAGENS = {
  SOMENTE_OWNER: "Só quem criou o casamento pode convidar.",
  CASAL_COMPLETO: "O casal já está completo (2 membros).",
  JA_E_MEMBRO: "Essa pessoa já faz parte do casamento.",
} as const;

/** Cria (ou recria) o convite. O token volta UMA vez para a tela montar o link. */
export async function gerarConvite(_prev: EstadoConvite, fd: FormData): Promise<EstadoConvite> {
  const ctx = await contexto();
  const bruto = typeof fd.get("email") === "string" ? (fd.get("email") as string) : "";
  const email = emailSchema.safeParse(bruto);
  if (!email.success) return { erro: "Informe um e-mail válido.", email: bruto };

  const r = await prisma.$transaction((tx) => criarConvite(tx, ctx, email.data));
  if (!r.ok) return { erro: MENSAGENS[r.motivo], email: bruto };

  revalidatePath("/configuracoes");
  return { convite: { token: r.token, email: r.email, expiraEm: r.expiraEm.toISOString() } };
}

export async function cancelarConviteAcao(conviteId: string): Promise<void> {
  const ctx = await contexto();
  if (typeof conviteId === "string") await cancelarConvite(prisma, ctx, conviteId);
  revalidatePath("/configuracoes");
}
