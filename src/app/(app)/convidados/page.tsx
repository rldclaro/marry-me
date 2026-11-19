// Convidados — docs/mockups/convidados.html
import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { carregarConvidados } from "@/server/convidados";
import { Cabecalho } from "@/components/shell/cabecalho";
import { AcoesConvidados } from "@/components/convidados/acoes";
import { KpisConvidados } from "@/components/convidados/kpis";
import { CustoPorGrupo } from "@/components/convidados/custo-por-grupo";
import { ListaConvidados } from "@/components/convidados/lista";

export const metadata: Metadata = { title: "Convidados · Marry Me" };

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export default async function ConvidadosPage() {
  const { ctx } = await exigirContextoDaPagina();
  const { convidados, resumo } = await carregarConvidados(prisma, ctx);
  const grupos = resumo.grupos.map((g) => g.grupo);

  return (
    <>
      <Cabecalho
        titulo="Convidados"
        subtitulo={`${plural(resumo.pessoas, "pessoa", "pessoas")} · ${plural(resumo.confirmados, "confirmado", "confirmados")}`}
      />
      <div className="flex max-w-3xl flex-col gap-3.5">
        <AcoesConvidados />
        <KpisConvidados resumo={resumo} />
        <CustoPorGrupo resumo={resumo} />
        <ListaConvidados convidados={convidados} grupos={grupos} />
      </div>
    </>
  );
}
