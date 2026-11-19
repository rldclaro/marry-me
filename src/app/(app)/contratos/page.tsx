// Lista de contratos — docs/mockups/contratos.html
import type { Metadata } from "next";
import Link from "next/link";
import Decimal from "decimal.js";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { listarContratosComParcelas } from "@/server/dados/contratos";
import { resumoContrato } from "@/lib/contratos/resumo";
import type { CategoriaContrato } from "@/lib/contratos/categorias";
import { formatarBRL } from "@/lib/dinheiro";
import { Cabecalho } from "@/components/shell/cabecalho";
import { CartaoContrato } from "@/components/contratos/cartao-contrato";
import { BotaoNovoContrato } from "@/components/contratos/botao-novo";

export const metadata: Metadata = { title: "Contratos · Marry Me" };

export default async function ContratosPage() {
  const { ctx } = await exigirContextoDaPagina();
  const contratos = await listarContratosComParcelas(prisma, ctx);

  const itens = contratos.map((c) => ({
    id: c.id,
    fornecedor: c.fornecedor,
    categoria: c.categoria as CategoriaContrato,
    resumo: resumoContrato(
      { valorTotal: c.valorTotal.toString(), entrada: c.entrada.toString() },
      c.parcelas.map((p) => ({ numero: p.numero, valor: p.valor.toString(), vencimento: p.vencimento, pago: p.pago })),
    ),
  }));
  const total = itens.reduce((acc, i) => acc.plus(i.resumo.total), new Decimal(0));
  const n = itens.length;

  return (
    <>
      <Cabecalho
        titulo="Contratos"
        subtitulo={`${n} ${n === 1 ? "fornecedor" : "fornecedores"} · ${formatarBRL(total)}`}
        acao={<BotaoNovoContrato />}
      />

      {n === 0 ? (
        <div className="rounded-2xl border border-dashed border-borda bg-superficie p-8 text-center">
          <p className="font-medium">Nenhum contrato ainda.</p>
          <p className="mt-1 text-sm text-suave">Cadastre o primeiro fornecedor e as parcelas são geradas automaticamente.</p>
          <Link href="/contratos/novo" className="mt-4 inline-block rounded-[10px] bg-accent px-4 py-2.5 text-sm font-medium text-sobre-accent">
            + Novo contrato
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
          {itens.map((i) => (
            <CartaoContrato key={i.id} {...i} />
          ))}
        </div>
      )}
    </>
  );
}
