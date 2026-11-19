// Primeiro acesso — passo 2 de 2 (opcional): convidar o parceiro. "Pular" leva à Visão Geral.
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCasamentoAtual } from "@/server/tenant";
import { ConvidarParceiro } from "@/components/casamento/convidar-parceiro";

export const metadata: Metadata = { title: "Convidar parceiro · Marry Me" };

export default async function ConviteOnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const ctx = await getCasamentoAtual(session);
  if (!ctx) redirect("/primeiro-acesso");
  if (ctx.papel !== "OWNER") redirect("/");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[440px] flex-col justify-center px-6 py-10">
      <div className="mb-[26px] text-center">
        <div className="font-script text-[44px] leading-none text-accent-texto">Quase lá</div>
        <p className="mt-2 text-sm text-suave">Convide seu par para dividir o painel</p>
        <p className="mt-1.5 text-xs text-apagado">Passo 2 de 2</p>
      </div>

      <div className="rounded-2xl border border-borda bg-superficie p-4">
        <ConvidarParceiro />
      </div>

      <Link
        href="/"
        className="mt-6 rounded-xl border border-borda bg-superficie p-[15px] text-center text-[15px] font-semibold text-texto-2 hover:bg-hover"
      >
        Ir para o painel
      </Link>
      <p className="mt-3 text-center text-[13px] text-suave">Dá para convidar depois, em Configurações.</p>
    </main>
  );
}
