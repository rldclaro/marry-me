// Cálculos da Visão Geral (CLAUDE.md: "cobrir cálculos da Visão Geral").
import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { calcularVisaoGeral, type ContratoVG } from "@/lib/visao-geral";

const HOJE = "2026-11-18";
let seq = 0;
const parcela = (numero: number, valor: string, vencimento: string, pago = false) => ({ id: `p${++seq}`, numero, valor, vencimento, pago });
const contrato = (c: Partial<ContratoVG> & Pick<ContratoVG, "valorTotal">): ContratoVG => ({
  id: `c${++seq}`,
  fornecedor: "Fornecedor",
  categoria: "OUTROS",
  entrada: "0",
  parcelas: [],
  ...c,
});

// Cenário parecido com o do mockup
const buffet = contrato({
  fornecedor: "Buffet Sabor & Arte",
  categoria: "ALIMENTACAO",
  valorTotal: "28000",
  entrada: "0",
  parcelas: [
    parcela(1, "3500", "2026-09-20", true),
    parcela(2, "3500", "2026-10-20", true),
    parcela(3, "3500", "2026-11-20"),
    ...[4, 5, 6, 7, 8].map((n) => parcela(n, "3500", `2027-0${n - 3}-20`)),
  ],
});
const espaco = contrato({
  fornecedor: "Espaço Chácara Recanto",
  categoria: "ESPACO",
  valorTotal: "22000",
  entrada: "6000",
  parcelas: [parcela(1, "1600", "2026-10-25", true), parcela(2, "1600", "2026-11-25"), parcela(3, "12800", "2026-12-25")],
});
const convites = contrato({ fornecedor: "Convites Papel", categoria: "CONVITES", valorTotal: "1900", entrada: "1900", parcelas: [] });

describe("KPIs derivados", () => {
  const v = calcularVisaoGeral([buffet, espaco, convites], null, HOJE);

  it("custo total = Σ valorTotal dos contratos", () => {
    expect(v.custoTotal.toFixed(2)).toBe("51900.00");
    expect(v.fornecedores).toBe(3);
  });

  it("já pago = Σ entradas + Σ parcelas pagas", () => {
    // entradas: 0 + 6000 + 1900 ; pagas: 3500 + 3500 + 1600
    expect(v.pago.toFixed(2)).toBe("16500.00");
  });

  it("falta pagar = total − pago", () => {
    expect(v.falta.toFixed(2)).toBe("35400.00");
    expect(v.falta.plus(v.pago).equals(v.custoTotal)).toBe(true);
  });

  it("% pago arredonda para baixo", () => {
    expect(v.percentualPago).toBe(31); // 16500 / 51900 = 31,79%
  });

  it("próximo vencimento = parcela NÃO paga com a menor data", () => {
    expect(v.proximo).toMatchObject({ fornecedor: "Buffet Sabor & Arte", numero: 3, vencimento: "2026-11-20", totalParcelas: 8 });
    expect(v.proximo?.valor.toFixed(2)).toBe("3500.00");
  });

  it("pendentes em ordem de vencimento", () => {
    expect(v.pendentes.slice(0, 3).map((p) => p.vencimento)).toEqual(["2026-11-20", "2026-11-25", "2026-12-25"]);
  });

  it("próximos 30 dias (0..30, inclusive)", () => {
    // dentro: 20/11 (2 dias) e 25/11 (7 dias); fora: 20/12 (32 dias) e 25/12 (37 dias)
    expect(v.proximos30Dias.quantidade).toBe(2);
    expect(v.proximos30Dias.total.toFixed(2)).toBe("5100.00");
  });
});

describe("próximo vencimento — casos de borda", () => {
  it("parcela vencida (não paga) é a próxima", () => {
    const c = contrato({ valorTotal: "300", parcelas: [parcela(1, "100", "2026-11-01"), parcela(2, "200", "2026-12-01")] });
    const v = calcularVisaoGeral([c], null, HOJE);
    expect(v.proximo?.vencimento).toBe("2026-11-01");
    expect(v.vencidas).toMatchObject({ quantidade: 1 });
    expect(v.vencidas.total.toFixed(2)).toBe("100.00");
  });

  it("parcela que vence HOJE não é vencida e entra nos 30 dias", () => {
    const c = contrato({ valorTotal: "100", parcelas: [parcela(1, "100", HOJE)] });
    const v = calcularVisaoGeral([c], null, HOJE);
    expect(v.vencidas.quantidade).toBe(0);
    expect(v.proximos30Dias.quantidade).toBe(1);
  });

  it("dia 30 entra, dia 31 não", () => {
    const c = contrato({ valorTotal: "200", parcelas: [parcela(1, "100", "2026-12-18"), parcela(2, "100", "2026-12-19")] });
    expect(calcularVisaoGeral([c], null, HOJE).proximos30Dias.quantidade).toBe(1);
  });

  it("empate de data → ordem alfabética do fornecedor (determinístico)", () => {
    const a = contrato({ fornecedor: "Zeca", valorTotal: "1", parcelas: [parcela(1, "1", "2026-12-01")] });
    const b = contrato({ fornecedor: "Ana", valorTotal: "1", parcelas: [parcela(1, "1", "2026-12-01")] });
    expect(calcularVisaoGeral([a, b], null, HOJE).proximo?.fornecedor).toBe("Ana");
  });

  it("tudo pago → sem próximo", () => {
    const c = contrato({ valorTotal: "100", parcelas: [parcela(1, "100", "2026-11-01", true)] });
    const v = calcularVisaoGeral([c], null, HOJE);
    expect([v.proximo, v.percentualPago, v.falta.toFixed(2)]).toEqual([null, 100, "0.00"]);
  });
});

describe("sem contratos", () => {
  it("tudo zerado, sem divisão por zero", () => {
    const v = calcularVisaoGeral([], "80000", HOJE);
    expect([v.custoTotal.toFixed(2), v.pago.toFixed(2), v.falta.toFixed(2), v.percentualPago]).toEqual(["0.00", "0.00", "0.00", 0]);
    expect([v.proximo, v.categorias]).toEqual([null, []]);
    expect(v.orcamento).toMatchObject({ estourado: false, percentualUsado: 0 });
  });
});

describe("Orçamento vs Real", () => {
  const dois = [contrato({ valorTotal: "60000" }), contrato({ valorTotal: "25000.50" })]; // real = 85.000,50

  it("orçamento nulo → null (tela mostra 'defina seu orçamento')", () => {
    expect(calcularVisaoGeral(dois, null, HOJE).orcamento).toBeNull();
    expect(calcularVisaoGeral(dois, undefined, HOJE).orcamento).toBeNull();
  });

  it("orçamento zero é tratado como não definido", () => {
    expect(calcularVisaoGeral(dois, "0", HOJE).orcamento).toBeNull();
  });

  it("dentro da meta: diferença positiva, sem alerta", () => {
    const o = calcularVisaoGeral(dois, "100000", HOJE).orcamento!;
    expect([o.planejado.toFixed(2), o.real.toFixed(2), o.diferenca.toFixed(2)]).toEqual(["100000.00", "85000.50", "14999.50"]);
    expect([o.estourado, o.percentualUsado]).toEqual([false, 85]);
  });

  it("exatamente na meta NÃO é estouro", () => {
    const o = calcularVisaoGeral(dois, "85000.50", HOJE).orcamento!;
    expect([o.estourado, o.diferenca.toFixed(2), o.percentualUsado]).toEqual([false, "0.00", 100]);
  });

  it("1 centavo acima da meta → ESTOURADO (alerta)", () => {
    const o = calcularVisaoGeral(dois, "85000.49", HOJE).orcamento!;
    expect([o.estourado, o.diferenca.toFixed(2)]).toEqual([true, "-0.01"]);
  });

  it("bem acima: percentual passa de 100", () => {
    const o = calcularVisaoGeral(dois, "50000", HOJE).orcamento!;
    expect([o.estourado, o.percentualUsado, o.diferenca.toFixed(2)]).toEqual([true, 170, "-35000.50"]);
  });

  it("aceita Prisma.Decimal (como vem do banco)", () => {
    expect(calcularVisaoGeral(dois, new Prisma.Decimal("90000"), HOJE).orcamento?.estourado).toBe(false);
  });
});

describe("Gastos por categoria", () => {
  const cs = [
    contrato({ categoria: "ESPACO", valorTotal: "22000" }),
    contrato({ categoria: "ALIMENTACAO", valorTotal: "28000" }),
    contrato({ categoria: "ALIMENTACAO", valorTotal: "3600" }),
    contrato({ categoria: "DECORACAO", valorTotal: "13000" }),
    contrato({ categoria: "MUSICA", valorTotal: "13000" }),
    contrato({ categoria: "INVALIDA", valorTotal: "100" }),
  ];
  const v = calcularVisaoGeral(cs, null, HOJE);

  it("soma por categoria e ordena do maior para o menor", () => {
    expect(v.categorias.map((c) => [c.categoria, c.total.toFixed(2), c.quantidade])).toEqual([
      ["ALIMENTACAO", "31600.00", 2],
      ["ESPACO", "22000.00", 1],
      ["DECORACAO", "13000.00", 1], // empate → ordem do enum
      ["MUSICA", "13000.00", 1],
      ["OUTROS", "100.00", 1], // categoria desconhecida cai em Outros
    ]);
  });

  it("barra relativa à maior categoria (maior = 100%)", () => {
    expect(v.categorias.map((c) => c.percentualDoMaior)).toEqual([100, 69, 41, 41, 0]);
  });

  it("soma das categorias = custo total", () => {
    const soma = v.categorias.reduce((a, c) => a.plus(c.total), new Prisma.Decimal(0));
    expect(soma.toFixed(2)).toBe(v.custoTotal.toFixed(2));
  });
});

describe("precisão (sem float)", () => {
  it("1.000 parcelas de R$ 0,10 pagas somam exatamente R$ 100,00", () => {
    const c = contrato({ valorTotal: "100", parcelas: Array.from({ length: 1000 }, (_, i) => parcela(i + 1, "0.10", "2026-01-01", true)) });
    const v = calcularVisaoGeral([c], null, HOJE);
    expect(v.pago.toFixed(2)).toBe("100.00");
    expect(v.falta.toFixed(2)).toBe("0.00");
    expect(v.percentualPago).toBe(100);
  });
});
