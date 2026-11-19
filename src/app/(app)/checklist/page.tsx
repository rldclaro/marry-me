import type { Metadata } from "next";
import { exigirContextoDaPagina } from "@/server/pagina";
import { Cabecalho, EmConstrucao } from "@/components/shell/cabecalho";

export const metadata: Metadata = { title: "Checklist · Marry Me" };

export default async function ChecklistPage() {
  await exigirContextoDaPagina();
  return (
    <>
      <Cabecalho titulo="Checklist" subtitulo="Tarefas por fase, de 12 meses até a semana do casamento" />
      <EmConstrucao etapa="Fase 2 (Etapa 9)">O módulo de checklist chega na Fase 2.</EmConstrucao>
    </>
  );
}
