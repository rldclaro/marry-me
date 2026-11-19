// Editar nomes, data e orçamento do casal. Destino dos links "defina a data / seu orçamento".
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { obterCasamento } from "@/server/dados/casamento";
import { valoresDoCasamento } from "@/lib/casamento-form";
import { Cabecalho } from "@/components/shell/cabecalho";
import { FormCasamento } from "@/components/casamento/form-casamento";
import { salvarCasamento } from "../actions";

export const metadata: Metadata = { title: "O casal · Marry Me" };

export default async function EditarCasalPage() {
  const { ctx } = await exigirContextoDaPagina();
  const casamento = await obterCasamento(prisma, ctx);
  if (!casamento) return null;

  return (
    <div className="max-w-xl">
      <Link href="/configuracoes" className="mb-3 inline-block text-sm text-suave hover:text-texto">
        ← Configurações
      </Link>
      <Cabecalho titulo="O casal" subtitulo="Nomes, data do casamento e orçamento planejado" />
      <FormCasamento acao={salvarCasamento} valoresIniciais={valoresDoCasamento(casamento)} rotuloBotao="Salvar" rotuloPendente="Salvando…" />
    </div>
  );
}
