// Necessidades — docs/mockups/necessidades.html
import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { listarNecessidades } from "@/server/dados/necessidades";
import { prepararNecessidades } from "@/lib/necessidades/progresso";
import { Cabecalho } from "@/components/shell/cabecalho";
import { Necessidades } from "@/components/necessidades/necessidades";

export const metadata: Metadata = { title: "Necessidades · Marry Me" };

export default async function NecessidadesPage() {
  const { ctx } = await exigirContextoDaPagina();
  const lista = prepararNecessidades(await listarNecessidades(prisma, ctx));
  return (
    <>
      <Cabecalho titulo="Necessidades" subtitulo="O que o casamento precisa — e o que já está coberto" />
      <Necessidades lista={lista} />
    </>
  );
}
