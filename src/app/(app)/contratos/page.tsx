import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { listarContratos } from "@/server/dados/contratos";
import { Cabecalho, EmConstrucao } from "@/components/shell/cabecalho";

export const metadata: Metadata = { title: "Contratos · Marry Me" };

export default async function ContratosPage() {
  const { ctx } = await exigirContextoDaPagina();
  const n = (await listarContratos(prisma, ctx)).length;
  return (
    <>
      <Cabecalho titulo="Contratos" subtitulo={`${n} ${n === 1 ? "contrato" : "contratos"}`} />
      <EmConstrucao etapa="Etapa 4">Lista de fornecedores e cadastro de contrato com geração de parcelas.</EmConstrucao>
    </>
  );
}
