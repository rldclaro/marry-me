import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { dinheiroParaInput, formatarBRL, parseDinheiro } from "@/lib/dinheiro";
import {
  chipData, civilParaDate, dateParaCivil, diasEntre, ehDataCivil, formatarDataCurta, formatarDiaMes, formatarMesAno,
  hojeSP, primeiroDiaDoMes, somarMesesNoDia,
} from "@/lib/datas";

describe("parseDinheiro", () => {
  it.each([
    ["1.234,56", "1234.56"],
    ["1234,56", "1234.56"],
    ["1234.56", "1234.56"],
    ["1.500", "1500"],
    ["1.234.567,8", "1234567.8"],
    ["R$ 22.000,00", "22000"],
    ["  0,01 ", "0.01"],
    ["0", "0"],
    ["1.5", "1.5"],
    ["10.001", "10001"], // ponto em grupo de 3 = milhar (padrão pt-BR)
  ])("%s → %s", (txt, esperado) => {
    expect(parseDinheiro(txt)?.equals(esperado)).toBe(true);
  });

  it.each(["", "abc", "-10", "1,234,56", "12.34.56", "1,999", "10.0001", "1.23,4", "1e5"])("%j → null", (txt) => {
    expect(parseDinheiro(txt)).toBeNull();
  });
});

describe("formatarBRL", () => {
  it.each([
    ["22000", "R$ 22.000"],
    ["1600.5", "R$ 1.600,50"],
    ["0.01", "R$ 0,01"],
    ["9999999999.99", "R$ 9.999.999.999,99"],
    ["0", "R$ 0"],
  ])("%s → %s", (v, txt) => {
    expect(formatarBRL(v)).toBe(txt);
  });

  it("centavos sempre", () => {
    expect(formatarBRL(new Decimal("22000"), { centavos: "sempre" })).toBe("R$ 22.000,00");
  });

  it("dinheiroParaInput", () => {
    expect(dinheiroParaInput("22000.00")).toBe("22000");
    expect(dinheiroParaInput("1600.5")).toBe("1600,50");
  });
});

describe("datas civis", () => {
  it("validação", () => {
    expect(ehDataCivil("2028-02-29")).toBe(true);
    expect(ehDataCivil("2027-02-29")).toBe(false);
    expect(ehDataCivil("2026-13-01")).toBe(false);
    expect(ehDataCivil("26-1-1")).toBe(false);
    expect(ehDataCivil(null)).toBe(false);
  });

  it("ida e volta com DATE do Postgres", () => {
    expect(dateParaCivil(civilParaDate("2026-11-25"))).toBe("2026-11-25");
  });

  it("diasEntre e hoje em SP", () => {
    expect(diasEntre("2026-11-18", "2026-11-25")).toBe(7);
    expect(diasEntre("2026-11-25", "2026-11-18")).toBe(-7);
    expect(diasEntre("2027-03-01", "2027-03-31")).toBe(30); // atravessa horário de verão em outros fusos
    expect(hojeSP(new Date("2026-11-20T02:00:00Z"))).toBe("2026-11-19");
  });

  it("somarMesesNoDia", () => {
    expect(somarMesesNoDia("2026-11-20", 2, 20)).toBe("2027-01-20");
    expect(somarMesesNoDia("2026-01-31", 1, 31)).toBe("2026-02-28");
    expect(somarMesesNoDia("2026-01-15", 24, 5)).toBe("2028-01-05");
  });

  it("formatações", () => {
    expect(formatarDiaMes("2026-11-05")).toBe("5 nov");
    expect(chipData("2026-12-01")).toEqual({ dia: "01", mes: "dez" });
    expect(formatarMesAno("2026-11-01")).toBe("Novembro 2026");
    expect(formatarDataCurta("2026-11-05")).toBe("05/11/2026");
    expect(primeiroDiaDoMes("2026-11-19")).toBe("2026-11-01");
  });
});
