// Shell do app logado: sidebar (desktop) / topo + abas (mobile) — e a SPLASH com os nomes.
//
// A splash aparece quando este layout MONTA: depois do login (login → splash → Visão Geral) ou
// ao abrir o app já logado. Navegar entre telas do painel não remonta o layout → não repete.
import { Suspense } from "react";
import { prisma } from "@/server/db";
import { obterCasamento } from "@/server/dados/casamento";
import { exigirContextoDaPagina } from "@/server/pagina";
import { diasAteCasamento, iniciaisCasal, nomeCasal, seloCasal, textoContagem } from "@/lib/casal";
import { SCRIPT_SPLASH_INICIO, estadoDoSplash } from "@/lib/splash";
import { Sidebar } from "@/components/shell/sidebar";
import { TopoMobile } from "@/components/shell/topo-mobile";
import { AbasMobile } from "@/components/shell/abas-mobile";
import type { CasalShell } from "@/components/shell/tipos";
import { Splash } from "@/components/splash/splash";
import { SinalPaginaPronta } from "@/components/splash/sinais";
import { CarregandoPainel } from "@/components/shell/carregando";
import { variaveisDoTema } from "@/lib/temas";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { ctx } = await exigirContextoDaPagina();
  const casamento = await obterCasamento(prisma, ctx);

  const n1 = casamento?.nomeNoivo1 ?? "";
  const n2 = casamento?.nomeNoivo2 ?? "";
  const casal: CasalShell = {
    nome: nomeCasal(n1, n2),
    selo: seloCasal(n1, n2),
    iniciais: iniciaisCasal(n1, n2),
    contagem: textoContagem(diasAteCasamento(casamento?.dataCasamento)),
  };

  return (
    <>
      <Splash estado={estadoDoSplash(casamento)} />
      {/* Marca o instante em que a splash apareceu num carregamento completo (base do mínimo/teto).
          Em navegação interna (ex.: após o login) este script não roda — e a splash conta da montagem. */}
      <script dangerouslySetInnerHTML={{ __html: SCRIPT_SPLASH_INICIO }} />

      {/* Tema do casal: sobrescreve as variáveis de accent para todo o app logado. */}
      <div className="flex min-h-screen" style={variaveisDoTema(casamento?.tema) as React.CSSProperties}>
        <Sidebar casal={casal} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopoMobile casal={casal} />
          <main className="flex-1 px-5 pt-5 pb-28 md:px-11 md:py-9">
            {/* Streaming: shell + splash primeiro; o conteúdo (com os dados) chega depois e, ao montar,
                o SinalPaginaPronta fecha o marco "dados" da barra de progresso real. */}
            <Suspense fallback={<CarregandoPainel />}>
              {children}
              <SinalPaginaPronta />
            </Suspense>
          </main>
        </div>
        <AbasMobile />
      </div>
    </>
  );
}
