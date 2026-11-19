// Página do link de convite. Pública (o proxy deixa passar): quem não está logado vê o convite
// e é levado a entrar/criar conta, voltando para cá depois.
import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/server/db";
import { lerConvite } from "@/server/convites/aceite";
import { mascararEmail } from "@/server/convites/token";
import { getCasamentoAtual } from "@/server/tenant";
import { sair } from "@/app/(auth)/actions";
import { BotaoAceitar } from "./botao-aceitar";

export const metadata: Metadata = { title: "Convite · Marry Me", robots: { index: false } };

const INVALIDO: Record<string, string> = {
  INEXISTENTE: "Este link de convite não é válido.",
  EXPIRADO: "Este convite expirou. Peça um novo link a quem convidou você.",
  USADO: "Este convite já foi usado.",
  CANCELADO: "Este convite foi cancelado. Peça um novo link a quem convidou você.",
};

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[440px] flex-col justify-center gap-5 px-6 py-10 text-center">
      <div className="font-serif text-2xl font-semibold tracking-[0.14em] uppercase">Marry Me</div>
      {children}
    </main>
  );
}

export default async function ConvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { situacao, convite } = await lerConvite(prisma, token);

  if (situacao !== "VALIDO" || !convite) {
    return (
      <Moldura>
        <p className="text-texto-2">{INVALIDO[situacao]}</p>
        <Link href="/" className="text-sm font-semibold text-accent-texto">
          Ir para o início
        </Link>
      </Moldura>
    );
  }

  const casal = `${convite.casamento.nomeNoivo1} & ${convite.casamento.nomeNoivo2}`;
  const aqui = `/convite/${token}`;
  const session = await auth();
  const cabecalho = (
    <div>
      <div className="font-script text-[40px] leading-none text-accent-texto">{casal}</div>
      <p className="mt-3 text-sm text-texto-2">
        {convite.criadoPor.nome} convidou você para acompanhar o painel do casamento.
      </p>
      <p className="mt-1 text-xs text-suave">Convite para {mascararEmail(convite.email)}</p>
    </div>
  );

  // Não logado → entrar ou criar conta, voltando para este link.
  if (!session?.user?.id) {
    const de = encodeURIComponent(aqui);
    return (
      <Moldura>
        {cabecalho}
        <div className="flex flex-col gap-3">
          <Link href={`/cadastro?de=${de}`} className="rounded-xl bg-accent p-[15px] text-[15px] font-semibold text-sobre-accent hover:bg-accent-forte">
            Criar minha conta
          </Link>
          <Link href={`/login?de=${de}`} className="rounded-xl border border-borda bg-superficie p-[15px] text-[15px] font-semibold text-texto-2 hover:bg-hover">
            Já tenho conta — entrar
          </Link>
        </div>
        <p className="text-xs text-suave">Use o mesmo e-mail que recebeu o convite.</p>
      </Moldura>
    );
  }

  // Logado com outro e-mail.
  if (session.user.email !== convite.email) {
    return (
      <Moldura>
        {cabecalho}
        <p className="rounded-[10px] bg-avencer-suave px-3 py-2 text-sm text-avencer">
          Você está conectado como {session.user.email}, mas o convite é para outro e-mail.
        </p>
        <form action={sair}>
          <button type="submit" className="w-full rounded-xl border border-borda bg-superficie p-[15px] text-[15px] font-semibold text-texto-2 hover:bg-hover">
            Sair e entrar com o e-mail do convite
          </button>
        </form>
      </Moldura>
    );
  }

  const ctx = await getCasamentoAtual(session);
  if (ctx?.casamentoId === convite.casamentoId) {
    return (
      <Moldura>
        {cabecalho}
        <p className="text-sm text-texto-2">Você já faz parte deste casamento.</p>
        <Link href="/" className="rounded-xl bg-accent p-[15px] text-[15px] font-semibold text-sobre-accent">
          Ir para o painel
        </Link>
      </Moldura>
    );
  }
  if (ctx) {
    return (
      <Moldura>
        {cabecalho}
        <p className="rounded-[10px] bg-vencido-suave px-3 py-2 text-sm text-vencido">
          Sua conta já participa de outro casamento, então não é possível aceitar este convite.
        </p>
        <Link href="/" className="text-sm font-semibold text-accent-texto">
          Voltar ao meu painel
        </Link>
      </Moldura>
    );
  }

  return (
    <Moldura>
      {cabecalho}
      <BotaoAceitar token={token} />
    </Moldura>
  );
}
