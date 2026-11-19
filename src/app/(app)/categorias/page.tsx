import type { Metadata } from "next";
import { exigirContextoDaPagina } from "@/server/pagina";
import { Cabecalho, EmConstrucao } from "@/components/shell/cabecalho";

export const metadata: Metadata = { title: "Categorias · Marry Me" };

// Desktop tem item próprio na sidebar; no mobile, Categorias vive dentro da Visão Geral.
export default async function CategoriasPage() {
  await exigirContextoDaPagina();
  return (
    <>
      <Cabecalho titulo="Categorias" subtitulo="Gastos por categoria" />
      <EmConstrucao etapa="Etapa 5">Distribuição dos gastos por categoria de fornecedor.</EmConstrucao>
    </>
  );
}
