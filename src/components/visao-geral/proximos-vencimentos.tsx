// "Próximos vencimentos" — mockups visao-geral-*. Somente leitura (pagar fica em Vencimentos/Contrato).
import Link from "next/link";
import type { VisaoGeral } from "@/lib/visao-geral";
import { INFO_CATEGORIA } from "@/lib/contratos/categorias";
import { prazoParcela, type TomPrazo } from "@/lib/contratos/resumo";
import { formatarBRL } from "@/lib/dinheiro";
import { chipData, type DataCivil } from "@/lib/datas";
import { Cartao } from "./cartao";

const TOM: Record<TomPrazo, string> = {
  vencido: "bg-vencido-suave text-vencido",
  alerta: "bg-avencer-suave text-avencer",
  neutro: "bg-divisor text-suave",
};

export const LIMITE_PROXIMOS = 5;

export function ProximosVencimentos({ visao, hoje }: { visao: VisaoGeral; hoje: DataCivil }) {
  const itens = visao.pendentes.slice(0, LIMITE_PROXIMOS);
  const { quantidade, total } = visao.proximos30Dias;

  return (
    <Cartao className="min-w-0 px-4 py-[18px] md:flex-[999_1_540px] md:p-6">
      <div className="mb-2 flex items-center justify-between md:mb-1">
        <h2 className="text-[15px] font-bold md:text-base">Próximos vencimentos</h2>
        <Link href="/vencimentos" className="text-xs font-semibold text-accent-texto hover:text-texto md:text-[13px]">
          Ver todos
        </Link>
      </div>
      <p className="mb-2.5 hidden text-[13px] text-suave md:block">
        {quantidade} {quantidade === 1 ? "parcela" : "parcelas"} nos próximos 30 dias · {formatarBRL(total)}
        {visao.vencidas.quantidade > 0 && (
          <span className="font-semibold text-vencido">
            {" "}· {visao.vencidas.quantidade} {visao.vencidas.quantidade === 1 ? "vencida" : "vencidas"}
          </span>
        )}
      </p>

      {itens.length === 0 ? (
        <p className="border-t border-divisor pt-3 text-sm text-suave">
          Nenhuma parcela pendente. {visao.fornecedores === 0 && (
            <Link href="/contratos/novo" className="font-semibold text-accent-texto">Cadastre um contrato</Link>
          )}
        </p>
      ) : (
        <ul className="flex flex-col">
          {itens.map((p) => {
            const chip = chipData(p.vencimento);
            const prazo = prazoParcela(p.vencimento, hoje);
            const parcela = p.totalParcelas === 1 ? "À vista" : `Parcela ${p.numero} de ${p.totalParcelas}`;
            return (
              <li key={p.parcelaId} className="flex items-center gap-3 border-t border-divisor py-3 md:gap-4 md:py-3.5">
                <div className={`w-11 flex-none rounded-[9px] py-1.5 text-center md:w-[50px] md:rounded-[10px] md:py-[7px] ${prazo.tom === "vencido" ? "bg-vencido-suave" : "bg-chip"}`}>
                  <div className="text-base leading-none font-bold tabular-nums md:text-lg">{chip.dia}</div>
                  <div className="text-[10px] text-suave uppercase md:text-[11px] md:tracking-[0.04em]">{chip.mes}</div>
                </div>
                <Link href={`/contratos/${p.contratoId}`} className="min-w-0 flex-auto">
                  <div className="truncate text-sm font-semibold md:text-[15px]">{p.fornecedor}</div>
                  <div className="text-xs text-suave md:text-[13px]">
                    {parcela}
                    <span className="hidden md:inline"> · {INFO_CATEGORIA[p.categoria].rotulo}</span>
                  </div>
                </Link>
                <div className="flex-none text-right">
                  <div className="text-sm font-bold tabular-nums md:text-[15px]">{formatarBRL(p.valor)}</div>
                  <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap md:mt-1 md:px-2.5 md:text-[11px] ${TOM[prazo.tom]}`}>
                    {prazo.texto}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Cartao>
  );
}
