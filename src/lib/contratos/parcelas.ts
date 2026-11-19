// SERVICE de geração de parcelas — puro (sem banco), roda no servidor e na prévia do formulário.
//
// Regras:
// - restante = valorTotal − entrada, dividido em N parcelas.
// - Conta feita em CENTAVOS inteiros: base = ⌊restante/N⌋; os centavos que sobram
//   vão, 1 a 1, para as PRIMEIRAS parcelas. Ex.: 1.000,00 em 3× → 333,34 + 333,33 + 333,33.
//   Diferença máxima entre parcelas: R$ 0,01. Invariante: entrada + Σparcelas = valorTotal (exato).
// - Parcela 1 vence em `primeiroVencimento`; a k-ésima vence k−1 meses depois, no `diaVencimento`
//   (padrão: o dia do 1º vencimento). Mês sem esse dia → último dia do mês (31 → 28/29/30).
import Decimal from "decimal.js";
import { MAX_DINHEIRO } from "../dinheiro.ts";
import { dateParaCivil, diaDoMes, ehDataCivil, somarMesesNoDia, type DataCivil } from "../datas.ts";

export const MAX_PARCELAS = 120;

export interface TermosContrato {
  valorTotal: Decimal;
  entrada: Decimal;
  numeroParcelas: number;
  primeiroVencimento: DataCivil | null;
  diaVencimento: number | null;
}

export interface ParcelaGerada {
  numero: number;
  valor: Decimal;
  vencimento: DataCivil;
}

export type CampoTermos = "valorTotal" | "entrada" | "numeroParcelas" | "primeiroVencimento" | "diaVencimento";
export type ErrosTermos = Partial<Record<CampoTermos, string>>;

function casasDecimaisOk(d: Decimal) {
  return d.decimalPlaces() <= 2;
}

export function validarTermos(t: TermosContrato): ErrosTermos {
  const e: ErrosTermos = {};

  if (!t.valorTotal.isFinite() || t.valorTotal.lte(0)) e.valorTotal = "O valor total precisa ser maior que zero.";
  else if (!casasDecimaisOk(t.valorTotal)) e.valorTotal = "Use no máximo 2 casas decimais.";
  else if (t.valorTotal.gt(MAX_DINHEIRO)) e.valorTotal = "Valor alto demais.";

  if (!t.entrada.isFinite() || t.entrada.isNeg()) e.entrada = "A entrada não pode ser negativa.";
  else if (!casasDecimaisOk(t.entrada)) e.entrada = "Use no máximo 2 casas decimais.";
  else if (!e.valorTotal && t.entrada.gt(t.valorTotal)) e.entrada = "A entrada não pode ser maior que o valor total.";

  const n = t.numeroParcelas;
  if (!Number.isInteger(n) || n < 0 || n > MAX_PARCELAS) {
    e.numeroParcelas = `Informe de 0 a ${MAX_PARCELAS} parcelas.`;
  } else if (!e.valorTotal && !e.entrada) {
    const restanteCentavos = t.valorTotal.minus(t.entrada).times(100);
    if (restanteCentavos.isZero() && n > 0) e.numeroParcelas = "A entrada já cobre o valor total: use 0 parcelas.";
    else if (restanteCentavos.gt(0) && n === 0) e.numeroParcelas = "Informe ao menos 1 parcela para o restante.";
    else if (n > 0 && restanteCentavos.lt(n)) e.numeroParcelas = "Parcelas demais: cada uma precisa ter ao menos R$ 0,01.";
  }

  if (n > 0 && !ehDataCivil(t.primeiroVencimento)) e.primeiroVencimento = "Informe a data do 1º vencimento.";

  if (t.diaVencimento !== null && (!Number.isInteger(t.diaVencimento) || t.diaVencimento < 1 || t.diaVencimento > 31)) {
    e.diaVencimento = "O dia de vencimento vai de 1 a 31.";
  }

  return e;
}

export class TermosInvalidosError extends Error {
  constructor(public readonly erros: ErrosTermos) {
    super(`Termos de contrato inválidos: ${Object.values(erros).join(" ")}`);
    this.name = "TermosInvalidosError";
  }
}

export function gerarParcelas(t: TermosContrato): ParcelaGerada[] {
  const erros = validarTermos(t);
  if (Object.keys(erros).length > 0) throw new TermosInvalidosError(erros);

  const n = t.numeroParcelas;
  if (n === 0) return [];

  const primeiro = t.primeiroVencimento as DataCivil;
  const dia = t.diaVencimento ?? diaDoMes(primeiro);
  const restanteCentavos = t.valorTotal.minus(t.entrada).times(100); // inteiro (≤ 2 casas validadas)
  const base = restanteCentavos.dividedToIntegerBy(n);
  const sobra = restanteCentavos.minus(base.times(n)).toNumber(); // 0 ≤ sobra < n ≤ 120

  const parcelas: ParcelaGerada[] = [];
  for (let i = 1; i <= n; i++) {
    const centavos = i <= sobra ? base.plus(1) : base;
    parcelas.push({
      numero: i,
      valor: centavos.dividedBy(100),
      vencimento: i === 1 ? primeiro : somarMesesNoDia(primeiro, i - 1, dia),
    });
  }

  if (!somaConfere(t, parcelas)) {
    // Inalcançável pela matemática acima — proteção contra regressões.
    throw new Error("Soma das parcelas não confere com o valor total.");
  }
  return parcelas;
}

/** entrada + Σ(parcelas) = valorTotal, exatamente. */
export function somaConfere(t: Pick<TermosContrato, "valorTotal" | "entrada">, parcelas: { valor: Decimal.Value }[]): boolean {
  const soma = parcelas.reduce((acc, p) => acc.plus(p.valor), new Decimal(t.entrada));
  return soma.equals(t.valorTotal);
}

/** Reconstrói os termos a partir de um contrato salvo (as parcelas guardam N e o 1º vencimento). */
export function termosDoContrato(c: {
  valorTotal: Decimal.Value;
  entrada: Decimal.Value;
  diaVencimento: number | null;
  parcelas: { numero: number; vencimento: Date }[];
}): TermosContrato {
  const ordenadas = [...c.parcelas].sort((a, b) => a.numero - b.numero);
  return {
    valorTotal: new Decimal(c.valorTotal.toString()),
    entrada: new Decimal(c.entrada.toString()),
    numeroParcelas: ordenadas.length,
    primeiroVencimento: ordenadas[0] ? dateParaCivil(ordenadas[0].vencimento) : null,
    diaVencimento: c.diaVencimento,
  };
}

/** Os termos financeiros mudaram? (Se sim, as parcelas precisam ser regeradas.) */
export function termosMudaram(antes: TermosContrato, depois: TermosContrato): boolean {
  return (
    !antes.valorTotal.equals(depois.valorTotal) ||
    !antes.entrada.equals(depois.entrada) ||
    antes.numeroParcelas !== depois.numeroParcelas ||
    (depois.numeroParcelas > 0 && antes.primeiroVencimento !== depois.primeiroVencimento) ||
    antes.diaVencimento !== depois.diaVencimento
  );
}
