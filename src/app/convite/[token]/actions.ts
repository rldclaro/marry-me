"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/server/db";
import { aceitarConvite } from "@/server/convites/aceite";

export type EstadoAceite = { erro?: string } | undefined;

const MENSAGENS: Record<string, string> = {
  INEXISTENTE: "Convite não encontrado.",
  EXPIRADO: "Este convite expirou. Peça um novo link.",
  USADO: "Este convite já foi usado.",
  CANCELADO: "Este convite foi cancelado. Peça um novo link.",
  EMAIL_DIFERENTE: "Este convite é para outro e-mail. Entre com a conta do e-mail convidado.",
  OUTRO_CASAMENTO: "Sua conta já participa de outro casamento.",
  CASAL_COMPLETO: "Este casamento já tem 2 membros.",
  USUARIO_INEXISTENTE: "Conta não encontrada. Entre novamente.",
};

export async function aceitar(token: string): Promise<EstadoAceite> {
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?de=${encodeURIComponent(`/convite/${token}`)}`);
  const userId = session.user.id;

  const r = await prisma.$transaction((tx) => aceitarConvite(tx, token, userId));
  if (!r.ok) return { erro: MENSAGENS[r.motivo] ?? "Não foi possível aceitar o convite." };

  revalidatePath("/", "layout");
  redirect("/");
}
