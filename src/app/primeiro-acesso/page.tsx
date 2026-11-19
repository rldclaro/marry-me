// Primeiro acesso — passo 1 de 2: cria o casamento (docs/mockups/onboarding.html).
// Só para quem está logado e ainda não pertence a um casamento.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/server/db";
import { getCasamentoAtual } from "@/server/tenant";
import { convitesPendentesPara } from "@/server/convites/aceite";
import { sair } from "@/app/(auth)/actions";
import { FormCasamento } from "@/components/casamento/form-casamento";
import { Splash } from "@/components/splash/splash";
import { SinalPaginaPronta } from "@/components/splash/sinais";
import { SCRIPT_SPLASH_INICIO } from "@/lib/splash";
import { criarCasamento } from "./actions";

export const metadata: Metadata = { title: "Bem-vindos · Marry Me" };

const VAZIO = { nomeNoivo1: "", nomeNoivo2: "", dataCasamento: "", orcamentoPlanejado: "" };

export default async function PrimeiroAcessoPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (await getCasamentoAtual(session)) redirect("/");

  // Se alguém já convidou este e-mail, avisamos (o link do convite está com quem convidou).
  const convites = session.user.email ? await convitesPendentesPara(prisma, session.user.email) : [];

  return (
    <>
    {/* Ainda não há casal: splash só com a marca (spec §7), entre o login e o primeiro acesso. */}
    <Splash estado={{ tipo: "marca" }} />
    <script dangerouslySetInnerHTML={{ __html: SCRIPT_SPLASH_INICIO }} />
    <main className="mx-auto flex min-h-screen w-full max-w-[440px] flex-col justify-center px-6 py-10">
      <div className="mb-[26px] text-center">
        <div className="font-script text-[44px] leading-none text-accent-texto">Bem-vindos</div>
        <p className="mt-2 text-sm text-suave">Vamos configurar o casamento de vocês</p>
        <p className="mt-1.5 text-xs text-apagado">Passo 1 de 2</p>
      </div>

      {convites.length > 0 && (
        <div role="status" className="mb-5 rounded-xl border border-accent/30 bg-accent-suave p-3.5 text-sm text-accent-texto">
          <p className="font-semibold">Você foi convidado(a)!</p>
          <p className="mt-1 text-texto-2">
            {convites[0].criadoPor.nome} convidou você para o casamento{" "}
            <strong>
              {convites[0].casamento.nomeNoivo1} &amp; {convites[0].casamento.nomeNoivo2}
            </strong>
            . Abra o link que recebeu para entrar no painel de vocês — não crie um casamento novo.
          </p>
        </div>
      )}

      <FormCasamento
        acao={criarCasamento}
        valoresIniciais={VAZIO}
        rotuloBotao="Criar nosso painel"
        rotuloPendente="Criando…"
        rodape={
          <p className="text-center text-[13px] text-suave">
            Depois vocês convidam o parceiro e já começam a lançar os contratos.
          </p>
        }
      />

      <form action={sair} className="mt-8 text-center">
        <button type="submit" className="text-xs text-apagado underline-offset-2 hover:underline">
          Sair ({session.user.email})
        </button>
      </form>
      <SinalPaginaPronta />
    </main>
    </>
  );
}
