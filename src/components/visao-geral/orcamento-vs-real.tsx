// Orçamento planejado (meta) × custo real (Σ contratos). Alerta visual quando o real passa da meta.
// Não está nos mockups: segue os mesmos cartões, barras e cores de status do painel.
import Link from "next/link";
import type { OrcamentoVsReal as Dados } from "@/lib/visao-geral";
import { formatarBRL } from "@/lib/dinheiro";
import { Cartao, ROTULO_KPI } from "./cartao";

export function OrcamentoVsReal({ orcamento }: { orcamento: Dados | null }) {
  if (!orcamento) {
    return (
      <Cartao className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between md:px-6 md:py-[22px]">
        <div>
          <h2 className="text-[15px] font-semibold">Orçamento vs Real</h2>
          <p className="mt-1 text-[13px] text-suave">
            Defina seu orçamento planejado para comparar a meta com o que já foi contratado.
          </p>
        </div>
        <Link
          href="/configuracoes/casal"
          className="self-start rounded-[10px] border border-accent/50 px-4 py-2 text-sm font-semibold whitespace-nowrap text-accent-texto hover:bg-accent-suave md:self-auto"
        >
          Defina seu orçamento
        </Link>
      </Cartao>
    );
  }

  const { planejado, real, diferenca, estourado, percentualUsado } = orcamento;
  const largura = estourado ? 100 : percentualUsado;
  const marcaMeta = estourado ? planejado.dividedBy(real).times(100).floor().toNumber() : null;

  return (
    <Cartao
      className={`p-4 md:px-6 md:py-[22px] ${estourado ? "border-vencido/40" : ""}`}
      aria-labelledby="titulo-orcamento"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="titulo-orcamento" className="text-[15px] font-semibold">
          Orçamento vs Real
        </h2>
        {estourado ? (
          <span role="alert" className="inline-flex items-center gap-1.5 rounded-full bg-vencido-suave px-2.5 py-0.5 text-xs font-semibold text-vencido">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 9v4M12 17h.01" />
              <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
            </svg>
            Orçamento estourado
          </span>
        ) : (
          <span className="text-xs text-suave tabular-nums">{percentualUsado}% da meta comprometido</span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <div className={ROTULO_KPI}>Planejado</div>
          <div className="mt-1 text-base font-bold tabular-nums md:text-xl">{formatarBRL(planejado)}</div>
        </div>
        <div>
          <div className={ROTULO_KPI}>Real</div>
          <div className={`mt-1 text-base font-bold tabular-nums md:text-xl ${estourado ? "text-vencido" : ""}`}>{formatarBRL(real)}</div>
        </div>
        <div>
          <div className={ROTULO_KPI}>{estourado ? "Acima da meta" : "Disponível"}</div>
          <div className={`mt-1 text-base font-bold tabular-nums md:text-xl ${estourado ? "text-vencido" : "text-pago"}`}>
            {formatarBRL(diferenca.abs())}
          </div>
        </div>
      </div>

      <div
        className="relative mt-4 h-2.5 overflow-hidden rounded-full bg-divisor"
        role="progressbar"
        aria-label="Custo real em relação ao orçamento planejado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(percentualUsado, 100)}
        aria-valuetext={`${percentualUsado}% do orçamento`}
      >
        <div className={`h-full rounded-full ${estourado ? "bg-vencido" : "bg-pago"}`} style={{ width: `${largura}%` }} />
        {marcaMeta !== null && (
          <div className="absolute inset-y-0 w-0.5 bg-superficie" style={{ left: `${marcaMeta}%` }} aria-hidden="true" />
        )}
      </div>
      {estourado && (
        <p className="mt-2 text-xs text-vencido">
          O custo real passou a meta em {formatarBRL(diferenca.abs())} ({percentualUsado - 100}% acima).
        </p>
      )}
    </Cartao>
  );
}
