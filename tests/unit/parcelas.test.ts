// Service de geração de parcelas: soma exata, arredondamento de centavos, datas e validações.
import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import {
  MAX_PARCELAS, TermosInvalidosError, gerarParcelas, somaConfere, termosDoContrato, termosMudaram, validarTermos,
  type TermosContrato,
} from "@/lib/contratos/parcelas";

const D = (v: string) => new Decimal(v);
const termos = (t: Partial<Omit<TermosContrato, "valorTotal" | "entrada">> & { valorTotal: string; entrada?: string }): TermosContrato => ({
  numeroParcelas: 1,
  primeiroVencimento: "2026-12-10",
  diaVencimento: null,
  ...t,
  valorTotal: D(t.valorTotal),
  entrada: D(t.entrada ?? "0"),
});
const valores = (ps: { valor: Decimal }[]) => ps.map((p) => p.valor.toFixed(2));
const datas = (ps: { vencimento: string }[]) => ps.map((p) => p.vencimento);
const soma = (ps: { valor: Decimal }[]) => ps.reduce((a, p) => a.plus(p.valor), D("0"));

describe("gerarParcelas — valores", () => {
  it("divisão exata: 22.000 − 6.000 de entrada em 10× → 10 × 1.600,00", () => {
    const ps = gerarParcelas(termos({ valorTotal: "22000", entrada: "6000", numeroParcelas: 10 }));
    expect(ps).toHaveLength(10);
    expect(new Set(valores(ps))).toEqual(new Set(["1600.00"]));
    expect(soma(ps).plus(6000).equals(22000)).toBe(true);
  });

  it("ENTRADA 0: todo o valor vira parcelas", () => {
    const ps = gerarParcelas(termos({ valorTotal: "9000", entrada: "0", numeroParcelas: 6 }));
    expect(valores(ps)).toEqual(Array(6).fill("1500.00"));
    expect(soma(ps).toFixed(2)).toBe("9000.00");
  });

  it("1 PARCELA SÓ: recebe todo o restante, no 1º vencimento", () => {
    const ps = gerarParcelas(termos({ valorTotal: "1900.37", entrada: "400.12", numeroParcelas: 1 }));
    expect(ps).toEqual([{ numero: 1, valor: D("1500.25"), vencimento: "2026-12-10" }]);
  });

  it("ARREDONDAMENTO: 1.000,00 em 3× → 333,34 + 333,33 + 333,33 (centavo extra na 1ª)", () => {
    const ps = gerarParcelas(termos({ valorTotal: "1000", numeroParcelas: 3 }));
    expect(valores(ps)).toEqual(["333.34", "333.33", "333.33"]);
    expect(soma(ps).toFixed(2)).toBe("1000.00");
  });

  it("ARREDONDAMENTO: 100,00 em 7× → 10.000 centavos ÷ 7 = 1.428 resto 4 → 4 centavos extras nas 4 primeiras", () => {
    const ps = gerarParcelas(termos({ valorTotal: "100", numeroParcelas: 7 }));
    expect(valores(ps)).toEqual(["14.29", "14.29", "14.29", "14.29", "14.28", "14.28", "14.28"]);
    expect(soma(ps).toFixed(2)).toBe("100.00");
  });

  it("ARREDONDAMENTO: entrada com centavos — 10.000,01 − 0,02 em 3×", () => {
    const t = termos({ valorTotal: "10000.01", entrada: "0.02", numeroParcelas: 3 });
    const ps = gerarParcelas(t);
    expect(valores(ps)).toEqual(["3333.33", "3333.33", "3333.33"]);
    expect(somaConfere(t, ps)).toBe(true);
  });

  it("restante de exatamente N centavos → N × R$ 0,01", () => {
    const ps = gerarParcelas(termos({ valorTotal: "0.05", numeroParcelas: 5 }));
    expect(valores(ps)).toEqual(Array(5).fill("0.01"));
  });

  it("valor máximo de Decimal(12,2) não perde precisão", () => {
    const t = termos({ valorTotal: "9999999999.99", entrada: "0", numeroParcelas: 7 });
    const ps = gerarParcelas(t);
    expect(somaConfere(t, ps)).toBe(true);
    expect(valores(ps)[0]).toBe("1428571428.57");
  });

  it("entrada quita tudo → 0 parcelas", () => {
    expect(gerarParcelas(termos({ valorTotal: "1900", entrada: "1900", numeroParcelas: 0, primeiroVencimento: null }))).toEqual([]);
  });

  it("PROPRIEDADE: em 3.000 combinações a soma bate EXATAMENTE e a diferença entre parcelas é ≤ R$ 0,01", () => {
    let semente = 42; // pseudo-aleatório determinístico
    const rnd = (max: number) => ((semente = (semente * 1103515245 + 12345) % 2 ** 31), semente % max);
    for (let i = 0; i < 3000; i++) {
      const totalCent = 1 + rnd(5_000_000);
      const entradaCent = rnd(10) < 3 ? 0 : rnd(totalCent + 1);
      const restante = totalCent - entradaCent;
      if (restante === 0) continue;
      const n = 1 + rnd(Math.min(MAX_PARCELAS, restante));
      const t = termos({
        valorTotal: D(String(totalCent)).div(100).toFixed(2),
        entrada: D(String(entradaCent)).div(100).toFixed(2),
        numeroParcelas: n,
      });
      const ps = gerarParcelas(t);
      expect(ps).toHaveLength(n);
      expect(D("0").plus(t.entrada).plus(soma(ps)).equals(t.valorTotal), JSON.stringify({ totalCent, entradaCent, n })).toBe(true);
      const cents = ps.map((p) => p.valor.times(100).toNumber());
      expect(Math.max(...cents) - Math.min(...cents)).toBeLessThanOrEqual(1);
      expect(Math.min(...cents)).toBeGreaterThanOrEqual(1);
      expect(cents).toEqual([...cents].sort((a, b) => b - a)); // extras sempre nas primeiras
    }
  });
});

describe("gerarParcelas — datas de vencimento", () => {
  it("mensais no mesmo dia do 1º vencimento, virando o ano", () => {
    const ps = gerarParcelas(termos({ valorTotal: "400", numeroParcelas: 4, primeiroVencimento: "2026-11-20" }));
    expect(datas(ps)).toEqual(["2026-11-20", "2026-12-20", "2027-01-20", "2027-02-20"]);
  });

  it("dia 31 → último dia nos meses curtos (fev = 28; ano bissexto = 29)", () => {
    const ps = gerarParcelas(termos({ valorTotal: "500", numeroParcelas: 5, primeiroVencimento: "2027-12-31" }));
    expect(datas(ps)).toEqual(["2027-12-31", "2028-01-31", "2028-02-29", "2028-03-31", "2028-04-30"]);
    const ps2 = gerarParcelas(termos({ valorTotal: "200", numeroParcelas: 2, primeiroVencimento: "2027-01-31" }));
    expect(datas(ps2)).toEqual(["2027-01-31", "2027-02-28"]);
  });

  it("diaVencimento diferente: 1ª na data informada, demais no dia do mês escolhido", () => {
    const ps = gerarParcelas(termos({ valorTotal: "300", numeroParcelas: 3, primeiroVencimento: "2026-11-25", diaVencimento: 10 }));
    expect(datas(ps)).toEqual(["2026-11-25", "2026-12-10", "2027-01-10"]);
  });

  it("numeração 1..N", () => {
    const ps = gerarParcelas(termos({ valorTotal: "300", numeroParcelas: 3 }));
    expect(ps.map((p) => p.numero)).toEqual([1, 2, 3]);
  });
});

describe("validarTermos", () => {
  it.each([
    ["valor total zero", { valorTotal: "0" }, "valorTotal"],
    ["valor total negativo", { valorTotal: "-10" }, "valorTotal"],
    ["valor com 3 casas", { valorTotal: "10.001" }, "valorTotal"],
    ["valor acima do Decimal(12,2)", { valorTotal: "10000000000.00" }, "valorTotal"],
    ["entrada negativa", { valorTotal: "100", entrada: "-1" }, "entrada"],
    ["entrada maior que o total", { valorTotal: "100", entrada: "100.01" }, "entrada"],
    ["0 parcelas sobrando valor", { valorTotal: "100", numeroParcelas: 0 }, "numeroParcelas"],
    ["parcelas com entrada que já quita", { valorTotal: "100", entrada: "100", numeroParcelas: 2 }, "numeroParcelas"],
    ["parcelas de menos de 1 centavo", { valorTotal: "0.02", numeroParcelas: 3 }, "numeroParcelas"],
    ["parcelas acima do máximo", { valorTotal: "1000", numeroParcelas: MAX_PARCELAS + 1 }, "numeroParcelas"],
    ["parcelas fracionadas", { valorTotal: "1000", numeroParcelas: 2.5 }, "numeroParcelas"],
    ["sem 1º vencimento", { valorTotal: "1000", primeiroVencimento: null }, "primeiroVencimento"],
    ["data inexistente", { valorTotal: "1000", primeiroVencimento: "2026-02-30" }, "primeiroVencimento"],
    ["dia 0", { valorTotal: "1000", diaVencimento: 0 }, "diaVencimento"],
    ["dia 32", { valorTotal: "1000", diaVencimento: 32 }, "diaVencimento"],
  ] as const)("%s → erro em %s", (_n, t, campo) => {
    const erros = validarTermos(termos(t as never));
    expect(Object.keys(erros)).toContain(campo);
    expect(() => gerarParcelas(termos(t as never))).toThrow(TermosInvalidosError);
  });

  it("termos válidos → sem erros", () => {
    expect(validarTermos(termos({ valorTotal: "1000", entrada: "200", numeroParcelas: 4, diaVencimento: 31 }))).toEqual({});
  });
});

describe("termos de um contrato salvo", () => {
  const salvo = {
    valorTotal: "1000.00",
    entrada: "100.00",
    diaVencimento: 10,
    parcelas: [
      { numero: 2, vencimento: new Date("2027-01-10T00:00:00Z") },
      { numero: 1, vencimento: new Date("2026-12-10T00:00:00Z") },
    ],
  };

  it("reconstrói N e 1º vencimento a partir das parcelas", () => {
    const t = termosDoContrato(salvo);
    expect(t.numeroParcelas).toBe(2);
    expect(t.primeiroVencimento).toBe("2026-12-10");
    expect(t.valorTotal.toFixed(2)).toBe("1000.00");
  });

  it("detecta mudança só quando algo financeiro muda", () => {
    const t = termosDoContrato(salvo);
    expect(termosMudaram(t, { ...t })).toBe(false);
    expect(termosMudaram(t, { ...t, valorTotal: D("1000.00") })).toBe(false);
    expect(termosMudaram(t, { ...t, valorTotal: D("1000.01") })).toBe(true);
    expect(termosMudaram(t, { ...t, entrada: D("0") })).toBe(true);
    expect(termosMudaram(t, { ...t, numeroParcelas: 3 })).toBe(true);
    expect(termosMudaram(t, { ...t, primeiroVencimento: "2026-12-11" })).toBe(true);
    expect(termosMudaram(t, { ...t, diaVencimento: null })).toBe(true);
  });
});
