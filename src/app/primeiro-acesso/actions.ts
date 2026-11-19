"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/server/db";
import { criarCasamentoInicial } from "@/server/onboarding";
import { interpretarCasamentoForm, lerFormCasamento, type EstadoCasamentoForm } from "@/lib/casamento-form";

/** Passo 1 do primeiro acesso: cria o casamento e torna o usuário OWNER. */
export async function criarCasamento(_prev: EstadoCasamentoForm, fd: FormData): Promise<EstadoCasamentoForm> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const valores = lerFormCasamento(fd);
  const r = interpretarCasamentoForm(valores);
  if (!r.ok) return { erros: r.erros, valores };

  const res = await prisma.$transaction((tx) => criarCasamentoInicial(tx, userId, r.dados));
  if (!res.ok) redirect("/"); // já tinha casamento: nada a fazer

  revalidatePath("/", "layout");
  redirect("/primeiro-acesso/convite"); // passo 2 (opcional): convidar o parceiro
}
