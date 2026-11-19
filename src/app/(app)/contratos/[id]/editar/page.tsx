import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { obterContratoComParcelas } from "@/server/dados/contratos";
import { valoresDoContrato } from "@/lib/contratos/formulario";
import { Cabecalho } from "@/components/shell/cabecalho";
import { FormContrato } from "@/components/contratos/form-contrato";

export const metadata: Metadata = { title: "Editar contrato · Marry Me" };

export default async function EditarContratoPage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await exigirContextoDaPagina();
  const { id } = await params;
  const c = await obterContratoComParcelas(prisma, ctx, id);
  if (!c) notFound();

  return (
    <div className="max-w-2xl">
      <Cabecalho titulo="Editar contrato" subtitulo={c.fornecedor} />
      <FormContrato
        contratoId={c.id}
        valoresIniciais={valoresDoContrato(c)}
        termosBloqueados={c.parcelas.some((p) => p.pago)}
      />
    </div>
  );
}
