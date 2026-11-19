// Usuário logado que ainda não pertence a um casamento.
// Placeholder: o onboarding (nomes, data, orçamento) chega na Etapa 6.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCasamentoAtual } from "@/server/tenant";
import { sair } from "@/app/(auth)/actions";

export const metadata: Metadata = { title: "Primeiro acesso · Marry Me" };

export default async function PrimeiroAcessoPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (await getCasamentoAtual(session)) redirect("/");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-4 px-4 text-center">
      <h1 className="font-serif text-3xl font-semibold uppercase tracking-[0.14em]">Marry Me</h1>
      <p className="text-texto-2">Olá, {session.user.name}! Você ainda não faz parte de um casamento.</p>
      <p className="text-sm text-suave">O primeiro acesso (nomes, data e orçamento) chega na Etapa 6.</p>
      <form action={sair}>
        <button type="submit" className="rounded-[10px] border border-borda bg-superficie px-4 py-2.5 text-sm">
          Sair
        </button>
      </form>
    </main>
  );
}
