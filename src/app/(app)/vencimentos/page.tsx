// Vencimentos — docs/mockups/vencimentos.html
// Parcelas agrupadas por mês. Padrão: pendentes + pagas do mês atual em diante; ?historico=1 mostra tudo.
import type { Metadata } from "next";
import Link from "next/link";
import Decimal from "decimal.js";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { listarParcelasComContrato } from "@/server/dados/contratos";
import { dateParaCivil, diasEntre, formatarDiaMes, formatarMesAno, hojeSP, primeiroDiaDoMes } from "@/lib/datas";
import { formatarBRL } from "@/lib/dinheiro";
import { Cabecalho } from "@/components/shell/cabecalho";
import { LinhaParcela } from "@/components/contratos/linha-parcela";

export const metadata: Metadata = { title: "Vencimentos · Marry Me" };

const JANELA_DIAS = 30;

export default async function VencimentosPage({ searchParams }: { searchParams: Promise<{ historico?: string }> }) {
  const { ctx } = await exigirContextoDaPagina();
  const historico = (await searchParams).historico === "1";
  const hoje = hojeSP();
  const inicioDoMes = primeiroDiaDoMes(hoje);

  const todas = (await listarParcelasComContrato(prisma, ctx)).map((p) => ({
    id: p.id,
    numero: p.numero,
    valor: p.valor.toString(),
    vencimento: dateParaCivil(p.vencimento),
    pago: p.pago,
    fornecedor: p.contrato.fornecedor,
    totalParcelas: p.contrato._count.parcelas,
  }));

  const pendentes = todas.filter((p) => !p.pago);
  const proximas = pendentes.filter((p) => {
    const d = diasEntre(hoje, p.vencimento);
    return d >= 0 && d <= JANELA_DIAS;
  });
  const vencidas = pendentes.filter((p) => p.vencimento < hoje);
  const soma = (ps: { valor: string }[]) => ps.reduce((acc, p) => acc.plus(p.valor), new Decimal(0));

  const visiveis = historico ? todas : todas.filter((p) => !p.pago || p.vencimento >= inicioDoMes);
  const meses = new Map<string, typeof visiveis>();
  for (const p of visiveis) {
    const chave = p.vencimento.slice(0, 7);
    meses.set(chave, [...(meses.get(chave) ?? []), p]);
  }

  const n = proximas.length;
  return (
    <>
      <Cabecalho
        titulo="Vencimentos"
        subtitulo={`${n} ${n === 1 ? "parcela" : "parcelas"} em ${JANELA_DIAS} dias · ${formatarBRL(soma(proximas))}`}
      />

      {vencidas.length > 0 && (
        <p role="status" className="mb-4 rounded-[14px] bg-vencido-suave px-4 py-3 text-sm font-medium text-vencido">
          {vencidas.length} {vencidas.length === 1 ? "parcela vencida" : "parcelas vencidas"} · {formatarBRL(soma(vencidas))}
        </p>
      )}

      {visiveis.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-borda bg-superficie p-8 text-center">
          <p className="font-medium">Nenhuma parcela por aqui.</p>
          <p className="mt-1 text-sm text-suave">
            As parcelas aparecem quando você cadastra um <Link href="/contratos/novo" className="text-accent-forte underline">contrato</Link>.
          </p>
        </div>
      ) : (
        <div className="flex max-w-3xl flex-col gap-2.5">
          {[...meses.entries()].map(([mes, parcelas]) => (
            <section key={mes} className="flex flex-col gap-2.5">
              <h2 className="mt-2.5 text-xs font-semibold tracking-[0.06em] text-suave uppercase first:mt-1">
                {formatarMesAno(`${mes}-01`)}
              </h2>
              {parcelas.map((p) => (
                <LinhaParcela
                  key={p.id}
                  id={p.id}
                  valor={p.valor}
                  vencimento={p.vencimento}
                  pago={p.pago}
                  titulo={p.fornecedor}
                  subtitulo={
                    p.pago
                      ? `${formatarDiaMes(p.vencimento)} · ${p.totalParcelas === 1 ? "à vista" : `parcela ${p.numero} de ${p.totalParcelas}`}`
                      : p.totalParcelas === 1
                        ? "À vista"
                        : `Parcela ${p.numero} de ${p.totalParcelas}`
                  }
                  hoje={hoje}
                />
              ))}
            </section>
          ))}
        </div>
      )}

      {todas.length > 0 && (
        <Link href={historico ? "/vencimentos" : "/vencimentos?historico=1"} className="mt-6 inline-block text-sm text-suave underline-offset-2 hover:underline">
          {historico ? "Ocultar pagas de meses anteriores" : "Mostrar histórico completo"}
        </Link>
      )}
    </>
  );
}
