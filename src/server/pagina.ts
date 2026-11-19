// Guarda de página do app logado. Cada página e o layout chamam isto:
// sem sessão → /login; sem casamento → /primeiro-acesso.
// `cache` (React) faz layout + página compartilharem o mesmo resultado na mesma requisição.
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCasamentoAtual } from "./tenant.ts";

export const exigirContextoDaPagina = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const ctx = await getCasamentoAtual(session);
  if (!ctx) redirect("/primeiro-acesso");
  return { session, ctx };
});
