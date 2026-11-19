// Linha de parcela — docs/mockups/vencimentos.html
// Paga: ✓ verde + valor riscado + "pago". A vencer: chip de data + selo de prazo. Vencida: selo vermelho.
import { alternarPagamento } from "@/app/(app)/contratos/actions";
import { chipData, type DataCivil } from "@/lib/datas";
import { formatarBRL } from "@/lib/dinheiro";
import { prazoParcela, type TomPrazo } from "@/lib/contratos/resumo";
import { BotaoPagamento } from "./botao-pagamento";

const TOM: Record<TomPrazo, string> = {
  vencido: "bg-vencido-suave text-vencido",
  alerta: "bg-avencer-suave text-avencer",
  neutro: "bg-divisor text-suave",
};

export function LinhaParcela(props: {
  id: string;
  /** Valor em texto ("1600.00") — vindo de Prisma.Decimal#toString(). */
  valor: string;
  vencimento: DataCivil;
  pago: boolean;
  titulo: string;
  subtitulo: string;
  hoje: DataCivil;
}) {
  const chip = chipData(props.vencimento);
  const prazo = props.pago ? null : prazoParcela(props.vencimento, props.hoje);
  const acao = alternarPagamento.bind(null, props.id, !props.pago);

  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-borda bg-superficie px-3.5 py-3">
      {props.pago ? (
        <div className="flex size-[26px] flex-none items-center justify-center rounded-full bg-pago-suave" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="text-pago">
            <path d="M5 12l5 5 9-9" />
          </svg>
        </div>
      ) : (
        <div className={`w-[46px] flex-none rounded-[10px] py-1.5 text-center ${prazo?.tom === "vencido" ? "bg-vencido-suave" : "bg-chip"}`}>
          <div className="text-base leading-none font-bold">{chip.dia}</div>
          <div className="text-[10px] text-suave uppercase">{chip.mes}</div>
        </div>
      )}

      <div className="min-w-0 flex-auto">
        <div className="truncate text-sm font-semibold">{props.titulo}</div>
        <div className="truncate text-xs text-suave">{props.subtitulo}</div>
      </div>

      <div className="text-right">
        <div className={`text-sm font-bold whitespace-nowrap tabular-nums ${props.pago ? "text-suave line-through" : ""}`}>
          {formatarBRL(props.valor)}
        </div>
        {props.pago ? (
          <span className="text-[10px] font-semibold text-pago">pago</span>
        ) : (
          prazo && (
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${TOM[prazo.tom]}`}>
              {prazo.texto}
            </span>
          )
        )}
      </div>

      <BotaoPagamento acao={acao} pago={props.pago} descricao={`${props.titulo}, ${props.subtitulo}`} />
    </div>
  );
}
