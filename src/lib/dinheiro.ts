// Dinheiro: entrada do usuário (pt-BR) → Decimal, e Decimal → "R$ 1.234,56".
// Nunca passa por float: tudo é texto ↔ decimal.js.
import Decimal from "decimal.js";

/** Maior valor que cabe em Decimal(12,2). */
export const MAX_DINHEIRO = new Decimal("9999999999.99");

/**
 * Aceita "1.234,56", "1234,56", "1234.56", "1.234" (milhar), "R$ 1.234,56".
 * Retorna null se não for um valor válido (negativo, letras, mais de 2 casas…).
 */
export function parseDinheiro(entrada: string): Decimal | null {
  let s = entrada.trim().replace(/^R\$/i, "").replace(/\s/g, "");
  if (!s) return null;

  if (s.includes(",")) {
    // vírgula = decimal; pontos = milhar (só em grupos de 3)
    if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(s)) return null;
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, ""); // "1.500" = mil e quinhentos
  } else if (!/^\d+(\.\d{1,2})?$/.test(s)) {
    return null;
  }
  return new Decimal(s);
}

/**
 * "R$ 22.000" (sem centavos quando são zero) ou "R$ 1.600,01".
 * `centavos: "sempre"` força ",00".
 */
export function formatarBRL(valor: Decimal.Value, opcoes: { centavos?: "auto" | "sempre" } = {}): string {
  const d = new Decimal(valor).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const [inteiro, fracao] = d.abs().toFixed(2).split(".");
  const comMilhar = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const mostrarCentavos = opcoes.centavos === "sempre" || fracao !== "00";
  return `${d.isNegative() && !d.isZero() ? "-" : ""}R$ ${comMilhar}${mostrarCentavos ? `,${fracao}` : ""}`;
}

/** Valor para preencher um input de dinheiro: "1600,50" / "22000". */
export function dinheiroParaInput(valor: Decimal.Value): string {
  const d = new Decimal(valor);
  return d.isInteger() ? d.toFixed(0) : d.toFixed(2).replace(".", ",");
}
