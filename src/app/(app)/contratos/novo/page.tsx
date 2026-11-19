import type { Metadata } from "next";
import { exigirContextoDaPagina } from "@/server/pagina";
import { VALORES_INICIAIS } from "@/lib/contratos/formulario";
import { Cabecalho } from "@/components/shell/cabecalho";
import { FormContrato } from "@/components/contratos/form-contrato";

export const metadata: Metadata = { title: "Novo contrato · Marry Me" };

export default async function NovoContratoPage() {
  await exigirContextoDaPagina();
  return (
    <div className="max-w-2xl">
      <Cabecalho titulo="Novo contrato" subtitulo="As parcelas são geradas a partir dos termos" />
      <FormContrato contratoId={null} valoresIniciais={VALORES_INICIAIS} />
    </div>
  );
}
