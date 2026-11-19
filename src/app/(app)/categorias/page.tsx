import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { carregarVisaoGeral } from "@/server/visao-geral";
import { formatarBRL } from "@/lib/dinheiro";
import { Cabecalho } from "@/components/shell/cabecalho";
import { GastosPorCategoria } from "@/components/visao-geral/gastos-por-categoria";

export const metadata: Metadata = { title: "Categorias · Marry Me" };

// Desktop tem item próprio na sidebar; no mobile, o mesmo bloco aparece dentro da Visão Geral.
export default async function CategoriasPage() {
  const { ctx } = await exigirContextoDaPagina();
  const { visao } = await carregarVisaoGeral(prisma, ctx);
  const n = visao.categorias.length;

  return (
    <div className="max-w-2xl">
      <Cabecalho
        titulo="Categorias"
        subtitulo={`${n} ${n === 1 ? "categoria" : "categorias"} · ${formatarBRL(visao.custoTotal)}`}
      />
      <GastosPorCategoria visao={visao} />
    </div>
  );
}
