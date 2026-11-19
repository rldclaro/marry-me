import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { listarParcelas } from "@/server/dados/contratos";
import { Cabecalho, EmConstrucao } from "@/components/shell/cabecalho";

export const metadata: Metadata = { title: "Vencimentos · Marry Me" };

export default async function VencimentosPage() {
  const { ctx } = await exigirContextoDaPagina();
  const n = (await listarParcelas(prisma, ctx)).length;
  return (
    <>
      <Cabecalho titulo="Vencimentos" subtitulo={`${n} ${n === 1 ? "parcela" : "parcelas"}`} />
      <EmConstrucao etapa="Etapa 4">Calendário de parcelas por mês e marcar como pago.</EmConstrucao>
    </>
  );
}
