// Checklist — docs/mockups/checklist.html
import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { obterCasamento } from "@/server/dados/casamento";
import { listarTarefas } from "@/server/dados/tarefas";
import { faseAtual } from "@/lib/checklist/fases";
import { dateParaCivil, hojeSP } from "@/lib/datas";
import { Cabecalho } from "@/components/shell/cabecalho";
import { Checklist } from "@/components/checklist/checklist";

export const metadata: Metadata = { title: "Checklist · Marry Me" };

export default async function ChecklistPage() {
  const { ctx } = await exigirContextoDaPagina();
  const [casamento, tarefas] = await Promise.all([obterCasamento(prisma, ctx), listarTarefas(prisma, ctx)]);
  const data = casamento?.dataCasamento ? dateParaCivil(casamento.dataCasamento) : null;

  return (
    <>
      <Cabecalho titulo="Checklist" subtitulo="Tudo do casamento, por fase" />
      <Checklist tarefas={tarefas} faseAgora={faseAtual(data, hojeSP())} />
    </>
  );
}
