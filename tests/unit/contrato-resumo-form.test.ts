import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { prazoParcela, resumoContrato, statusParcela } from "@/lib/contratos/resumo";
import { interpretarContratoForm, VALORES_INICIAIS, valoresDoContrato } from "@/lib/contratos/formulario";
import { CATEGORIAS, INFO_CATEGORIA } from "@/lib/contratos/categorias";

describe("resumoContrato", () => {
  const parcelas = [
    { numero: 1, valor: "1600.00", vencimento: "2026-10-25", pago: true },
    { numero: 2, valor: "1600.00", vencimento: "2026-11-25", pago: false },
    { numero: 3, valor: "1600.00", vencimento: "2026-12-25", pago: false },
  ];

  it("pago = entrada + parcelas pagas; falta; percentual; próxima", () => {
    const r = resumoContrato({ valorTotal: "10000", entrada: "5200" }, parcelas);
    expect(r.pago.toFixed(2)).toBe("6800.00");
    expect(r.falta.toFixed(2)).toBe("3200.00");
    expect(r.percentualPago).toBe(68);
    expect(r.proxima).toMatchObject({ numero: 2, vencimento: "2026-11-25" });
    expect(r.totalParcelas).toBe(3);
  });

  it("quitado → 100% e sem próxima", () => {
    const r = resumoContrato({ valorTotal: "1900", entrada: "1900" }, []);
    expect([r.percentualPago, r.proxima, r.falta.toFixed(2)]).toEqual([100, null, "0.00"]);
  });

  it("percentual arredonda para baixo (99,99% não vira 100%)", () => {
    const r = resumoContrato({ valorTotal: "100.00", entrada: "99.99" }, [{ numero: 1, valor: "0.01", vencimento: "2027-01-01", pago: false }]);
    expect(r.percentualPago).toBe(99);
  });

  it("aceita Prisma.Decimal e Date (como vem do banco)", () => {
    const r = resumoContrato(
      { valorTotal: new Prisma.Decimal("300"), entrada: new Prisma.Decimal("0") },
      [{ numero: 1, valor: new Prisma.Decimal("300"), vencimento: new Date("2027-01-10T00:00:00Z"), pago: false }],
    );
    expect(r.proxima?.vencimento).toBe("2027-01-10");
  });
});

describe("status e prazo da parcela", () => {
  const hoje = "2026-11-18";
  it("status", () => {
    expect(statusParcela({ pago: true, vencimento: "2026-01-01" }, hoje)).toBe("pago");
    expect(statusParcela({ pago: false, vencimento: "2026-11-17" }, hoje)).toBe("vencido");
    expect(statusParcela({ pago: false, vencimento: "2026-11-18" }, hoje)).toBe("a-vencer");
  });

  it.each([
    ["2026-11-15", "vencida há 3 dias", "vencido"],
    ["2026-11-17", "vencida ontem", "vencido"],
    ["2026-11-18", "vence hoje", "alerta"],
    ["2026-11-19", "amanhã", "alerta"],
    ["2026-11-20", "em 2 dias", "alerta"],
    ["2026-11-25", "7 dias", "neutro"],
  ])("%s → %s (%s)", (venc, texto, tom) => {
    expect(prazoParcela(venc, hoje)).toEqual({ texto, tom });
  });
});

describe("interpretarContratoForm", () => {
  const ok = {
    fornecedor: "  Buffet Sabor & Arte ",
    categoria: "ALIMENTACAO",
    valorTotal: "28.000,00",
    entrada: "",
    numeroParcelas: "8",
    primeiroVencimento: "2026-12-20",
    diaVencimento: "",
  };

  it("converte texto em dados do domínio (entrada vazia = 0, dia vazio = null)", () => {
    const r = interpretarContratoForm(ok);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.dados.fornecedor).toBe("Buffet Sabor & Arte");
    expect(r.dados.termos.valorTotal.toFixed(2)).toBe("28000.00");
    expect(r.dados.termos.entrada.toFixed(2)).toBe("0.00");
    expect(r.dados.termos.numeroParcelas).toBe(8);
    expect(r.dados.termos.diaVencimento).toBeNull();
  });

  it.each([
    ["fornecedor", { fornecedor: "  " }],
    ["categoria", { categoria: "PIZZA" }],
    ["valorTotal", { valorTotal: "" }],
    ["valorTotal", { valorTotal: "vinte mil" }],
    ["entrada", { entrada: "30.000,00" }],
    ["numeroParcelas", { numeroParcelas: "" }],
    ["numeroParcelas", { numeroParcelas: "-1" }],
    ["primeiroVencimento", { primeiroVencimento: "" }],
    ["diaVencimento", { diaVencimento: "40" }],
    ["diaVencimento", { diaVencimento: "x" }],
  ])("erro em %s", (campo, mudanca) => {
    const r = interpretarContratoForm({ ...ok, ...mudanca });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.erros)).toContain(campo);
  });

  it("entrada inválida não gera mensagem duplicada", () => {
    const r = interpretarContratoForm({ ...ok, entrada: "abc" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.entrada).toBe("Valor inválido. Ex.: 5.000,00");
  });

  it("valores iniciais estão incompletos (não validam vazios)", () => {
    expect(interpretarContratoForm(VALORES_INICIAIS).ok).toBe(false);
  });

  it("valoresDoContrato → interpretar volta aos mesmos termos (ida e volta da edição)", () => {
    const salvo = {
      fornecedor: "Studio Luz",
      categoria: "FOTOGRAFIA",
      valorTotal: new Prisma.Decimal("9000.50"),
      entrada: new Prisma.Decimal("1500"),
      diaVencimento: 10,
      parcelas: [
        { numero: 1, vencimento: new Date("2026-12-10T00:00:00Z") },
        { numero: 2, vencimento: new Date("2027-01-10T00:00:00Z") },
      ],
    };
    const v = valoresDoContrato(salvo);
    expect(v).toMatchObject({ valorTotal: "9000,50", entrada: "1500", numeroParcelas: "2", primeiroVencimento: "2026-12-10", diaVencimento: "10" });
    const r = interpretarContratoForm(v);
    expect(r.ok && r.dados.termos.valorTotal.toFixed(2)).toBe("9000.50");
  });
});

describe("categorias", () => {
  it("espelham exatamente o enum Categoria do Prisma", () => {
    expect([...CATEGORIAS]).toEqual(Object.values(Prisma.dmmf.datamodel.enums.find((e) => e.name === "Categoria")!.values.map((v) => v.name)));
  });

  it("todas têm rótulo e cor", () => {
    for (const c of CATEGORIAS) expect(INFO_CATEGORIA[c].rotulo).toBeTruthy();
  });
});
