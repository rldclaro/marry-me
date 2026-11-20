// Detalhe do contrato: resumo, termos, parcelas (marcar como pago), inclusos, editar e excluir.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { obterContratoComParcelas } from "@/server/dados/contratos";
import { INFO_CATEGORIA, type CategoriaContrato } from "@/lib/contratos/categorias";
import { resumoContrato } from "@/lib/contratos/resumo";
import { formatarBRL } from "@/lib/dinheiro";
import { dateParaCivil, formatarDataCurta, hojeSP } from "@/lib/datas";
import { Cabecalho } from "@/components/shell/cabecalho";
import { BarraProgresso } from "@/components/contratos/barra-progresso";
import { LinhaParcela } from "@/components/contratos/linha-parcela";
import { BotaoExcluirContrato } from "@/components/contratos/botao-excluir";
import { Inclusos } from "@/components/contratos/inclusos";
import { listarInclusosDoContrato, listarNecessidades } from "@/server/dados/necessidades";
import { statusDerivado } from "@/lib/necessidades/progresso";

export const metadata: Metadata = { title: "Contrato · Marry Me" };

function Kpi({ rotulo, valor, className }: { rotulo: string; valor: string; className?: string }) {
  return (
    <div className="rounded-2xl border border-borda bg-superficie px-4 py-3.5">
      <div className="text-[11px] font-semibold tracking-[0.06em] text-suave uppercase">{rotulo}</div>
      <div className={`mt-1 text-lg font-bold tabular-nums md:text-xl ${className ?? ""}`}>{valor}</div>
    </div>
  );
}

export default async function ContratoPage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await exigirContextoDaPagina();
  const { id } = await params;
  const [c, inclusos, necessidades] = await Promise.all([
    obterContratoComParcelas(prisma, ctx, id),
    listarInclusosDoContrato(prisma, ctx, id),
    listarNecessidades(prisma, ctx),
  ]);
  if (!c) notFound();
  const opcoes = necessidades.map((n) => ({ id: n.id, nome: n.nome, coberta: statusDerivado(n) === "COBERTO" }));

  const categoria = INFO_CATEGORIA[c.categoria as CategoriaContrato];
  const parcelas = c.parcelas.map((p) => ({ ...p, valor: p.valor.toString(), vencimento: dateParaCivil(p.vencimento) }));
  const resumo = resumoContrato({ valorTotal: c.valorTotal.toString(), entrada: c.entrada.toString() }, parcelas);
  const hoje = hojeSP();

  return (
    <div className="max-w-3xl">
      <Link href="/contratos" className="mb-3 inline-block text-sm text-suave hover:text-texto">
        ← Contratos
      </Link>
      <Cabecalho
        titulo={c.fornecedor}
        subtitulo={categoria.rotulo}
        acao={
          <Link href={`/contratos/${c.id}/editar`} className="rounded-[10px] border border-borda bg-superficie px-4 py-2.5 text-sm font-medium text-texto-2 hover:bg-hover">
            Editar
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Kpi rotulo="Valor total" valor={formatarBRL(resumo.total)} className="col-span-2 md:col-span-1" />
        <Kpi rotulo="Já pago" valor={formatarBRL(resumo.pago)} className="text-pago" />
        <Kpi rotulo="Falta" valor={formatarBRL(resumo.falta)} />
      </div>
      <div className="mt-4">
        <BarraProgresso percentual={resumo.percentualPago} rotulo={`${resumo.percentualPago}% pago`} />
        <p className="mt-1.5 text-xs text-suave">
          {resumo.percentualPago}% pago
          {c.entrada.gt(0) && ` · inclui entrada de ${formatarBRL(c.entrada.toString())}`}
        </p>
      </div>

      <h2 className="mt-8 mb-3 text-[15px] font-bold">
        Parcelas <span className="font-normal text-suave">({parcelas.length})</span>
      </h2>
      {parcelas.length === 0 ? (
        <p className="rounded-[14px] border border-borda bg-superficie px-4 py-3 text-sm text-suave">
          Sem parcelas — o valor foi quitado na entrada.
        </p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {parcelas.map((p) => (
            <LinhaParcela
              key={p.id}
              id={p.id}
              valor={p.valor}
              vencimento={p.vencimento}
              pago={p.pago}
              titulo={`Parcela ${p.numero} de ${parcelas.length}`}
              subtitulo={p.pago && p.dataPagamento ? `paga em ${p.dataPagamento.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}` : `vence ${formatarDataCurta(p.vencimento)}`}
              hoje={hoje}
            />
          ))}
        </div>
      )}

      <Inclusos contratoId={c.id} categoriaContrato={c.categoria as CategoriaContrato} itens={inclusos} opcoes={opcoes} />

      <div className="mt-10 border-t border-divisor pt-5">
        <BotaoExcluirContrato id={c.id} fornecedor={c.fornecedor} />
      </div>
    </div>
  );
}
