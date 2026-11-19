// Cálculos de exibição de um contrato e de suas parcelas (pago, falta, próxima, status do prazo).
// Convenção: a ENTRADA conta como já paga (é quitada na assinatura do contrato).
import Decimal from "decimal.js";
import { dateParaCivil, diasEntre, type DataCivil } from "../datas.ts";

export interface ParcelaParaResumo {
  numero: number;
  valor: Decimal.Value;
  vencimento: Date | DataCivil;
  pago: boolean;
}

const civil = (v: Date | DataCivil) => (typeof v === "string" ? v : dateParaCivil(v));

export interface ResumoContrato {
  total: Decimal;
  pago: Decimal;
  falta: Decimal;
  /** 0–100, arredondado para baixo (só chega a 100 quando quitado). */
  percentualPago: number;
  proxima: { numero: number; valor: Decimal; vencimento: DataCivil } | null;
  totalParcelas: number;
}

export function resumoContrato(
  c: { valorTotal: Decimal.Value; entrada: Decimal.Value },
  parcelas: ParcelaParaResumo[],
): ResumoContrato {
  const total = new Decimal(c.valorTotal.toString());
  const pagoParcelas = parcelas.filter((p) => p.pago).reduce((acc, p) => acc.plus(p.valor.toString()), new Decimal(0));
  const pago = pagoParcelas.plus(c.entrada.toString());
  const falta = Decimal.max(total.minus(pago), 0);
  const percentualPago = total.isZero() ? 0 : pago.dividedBy(total).times(100).floor().toNumber();

  const pendentes = parcelas
    .filter((p) => !p.pago)
    .map((p) => ({ numero: p.numero, valor: new Decimal(p.valor.toString()), vencimento: civil(p.vencimento) }))
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento) || a.numero - b.numero);

  return { total, pago, falta, percentualPago: Math.min(percentualPago, 100), proxima: pendentes[0] ?? null, totalParcelas: parcelas.length };
}

export type StatusParcela = "pago" | "vencido" | "a-vencer";

export function statusParcela(p: { pago: boolean; vencimento: Date | DataCivil }, hoje: DataCivil): StatusParcela {
  if (p.pago) return "pago";
  return civil(p.vencimento) < hoje ? "vencido" : "a-vencer";
}

/** Até quantos dias o prazo aparece destacado em âmbar ("em 2 dias"). */
export const DIAS_ALERTA = 3;

export type TomPrazo = "vencido" | "alerta" | "neutro";

/** Selo de prazo de uma parcela NÃO paga: "vencida há 3 dias", "hoje", "amanhã", "em 2 dias", "7 dias". */
export function prazoParcela(vencimento: Date | DataCivil, hoje: DataCivil): { texto: string; tom: TomPrazo } {
  const d = diasEntre(hoje, civil(vencimento));
  if (d < 0) return { texto: d === -1 ? "vencida ontem" : `vencida há ${-d} dias`, tom: "vencido" };
  if (d === 0) return { texto: "vence hoje", tom: "alerta" };
  if (d === 1) return { texto: "amanhã", tom: "alerta" };
  if (d <= DIAS_ALERTA) return { texto: `em ${d} dias`, tom: "alerta" };
  return { texto: `${d} dias`, tom: "neutro" };
}
