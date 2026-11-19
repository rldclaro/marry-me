// "Pagamento do casamento" — barra pago/total com gradiente (mockups visao-geral-*).
import type { VisaoGeral } from "@/lib/visao-geral";
import { formatarBRL } from "@/lib/dinheiro";
import { Cartao } from "./cartao";

export function ProgressoPagamento({ visao }: { visao: VisaoGeral }) {
  return (
    <Cartao className="p-4 md:px-6 md:py-[22px]">
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2 md:mb-3.5">
        <h2 className="text-sm font-semibold md:text-[15px]">
          Pagamento<span className="hidden md:inline"> do casamento</span>
        </h2>
        <span className="text-xs text-suave md:hidden">{visao.percentualPago}% concluído</span>
        <span className="hidden text-[13px] text-suave md:inline">
          <span className="font-semibold text-pago">{formatarBRL(visao.pago)} pagos</span> de {formatarBRL(visao.custoTotal)}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Pagamento do casamento"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={visao.percentualPago}
        className="h-3 overflow-hidden rounded-full bg-divisor md:h-3.5"
      >
        <div className="h-full rounded-full bg-linear-to-r from-accent to-accent-2" style={{ width: `${visao.percentualPago}%` }} />
      </div>
      <div className="mt-2 hidden justify-between text-xs text-suave tabular-nums md:flex">
        <span>{visao.percentualPago}% concluído</span>
        <span>{formatarBRL(visao.falta)} restantes</span>
      </div>
    </Cartao>
  );
}
