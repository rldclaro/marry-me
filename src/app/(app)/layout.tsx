// Shell do app logado: sidebar (desktop) / topo + abas (mobile).
import { prisma } from "@/server/db";
import { obterCasamento } from "@/server/dados/casamento";
import { exigirContextoDaPagina } from "@/server/pagina";
import { diasAteCasamento, iniciaisCasal, nomeCasal, seloCasal, textoContagem } from "@/lib/casal";
import { Sidebar } from "@/components/shell/sidebar";
import { TopoMobile } from "@/components/shell/topo-mobile";
import { AbasMobile } from "@/components/shell/abas-mobile";
import type { CasalShell } from "@/components/shell/tipos";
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
    // Tema do casal: sobrescreve as variáveis de accent para todo o app logado.
    <div className="flex min-h-screen" style={variaveisDoTema(casamento?.tema) as React.CSSProperties}>
      <Sidebar casal={casal} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopoMobile casal={casal} />
        <main className="flex-1 px-5 pt-5 pb-28 md:px-11 md:py-9">{children}</main>
      </div>
      <AbasMobile />
    </div>
  );
}
