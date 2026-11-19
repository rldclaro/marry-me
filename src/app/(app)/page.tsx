// Visão Geral — placeholder (conteúdo real na Etapa 5).
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { obterCasamento } from "@/server/dados/casamento";
import { listarContratos } from "@/server/dados/contratos";
import { formatarDataLonga } from "@/lib/casal";
import { Cabecalho, EmConstrucao } from "@/components/shell/cabecalho";

export default async function VisaoGeralPage() {
  const { ctx } = await exigirContextoDaPagina();
  const [casamento, contratos] = await Promise.all([obterCasamento(prisma, ctx), listarContratos(prisma, ctx)]);

  const data = casamento?.dataCasamento ? formatarDataLonga(casamento.dataCasamento) : "Data a definir";
  const n = contratos.length;

  return (
    <>
      <Cabecalho titulo="Visão Geral" subtitulo={`${data} · ${n} ${n === 1 ? "fornecedor" : "fornecedores"}`} />
      <EmConstrucao etapa="Etapa 5">KPIs, Orçamento vs Real, próximos vencimentos e gastos por categoria.</EmConstrucao>
    </>
  );
}
