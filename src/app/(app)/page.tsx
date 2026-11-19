// Visão Geral — docs/mockups/visao-geral-desktop.html e visao-geral-mobile.html.
// Página somente leitura: tudo é derivado dos contratos/parcelas do casamento atual.
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { carregarVisaoGeral } from "@/server/visao-geral";
import { nomeCasal } from "@/lib/casal";
import { CabecalhoPainel } from "@/components/visao-geral/cabecalho-painel";
import { Kpis } from "@/components/visao-geral/kpis";
import { OrcamentoVsReal } from "@/components/visao-geral/orcamento-vs-real";
import { ProgressoPagamento } from "@/components/visao-geral/progresso-pagamento";
import { ProximosVencimentos } from "@/components/visao-geral/proximos-vencimentos";
import { GastosPorCategoria } from "@/components/visao-geral/gastos-por-categoria";

export default async function VisaoGeralPage() {
  const { ctx } = await exigirContextoDaPagina();
  const { casamento, visao, hoje } = await carregarVisaoGeral(prisma, ctx);

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-3 md:gap-[26px]">
      <CabecalhoPainel
        nomeCasal={nomeCasal(casamento?.nomeNoivo1 ?? "", casamento?.nomeNoivo2 ?? "")}
        dataCasamento={casamento?.dataCasamento ?? null}
      />
      <div className="mt-1 md:mt-0">
        <Kpis visao={visao} hoje={hoje} />
      </div>
      <OrcamentoVsReal orcamento={visao.orcamento} />
      <ProgressoPagamento visao={visao} />
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-start md:gap-5">
        <ProximosVencimentos visao={visao} hoje={hoje} />
        {/* No mobile, Categorias vive aqui dentro (spec §8). */}
        <GastosPorCategoria visao={visao} />
      </div>
    </div>
  );
}
