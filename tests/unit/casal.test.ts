import { describe, expect, it } from "vitest";
import {
  dataCivilSP, diasAteCasamento, formatarDataLonga, iniciaisCasal, nomeCasal, primeiroNome, seloCasal, textoContagem,
} from "@/lib/casal";

describe("nomes do casal", () => {
  it("usa o primeiro nome de cada noivo", () => {
    expect(primeiroNome("  Bárbara Souza ")).toBe("Bárbara");
    expect(nomeCasal("Bárbara Souza", "Rildo Claro")).toBe("Bárbara & Rildo");
  });

  it("iniciais e selo", () => {
    expect(iniciaisCasal("Bárbara", "Rildo")).toBe("BR");
    expect(seloCasal("bárbara", "rildo")).toBe("B&R");
    expect(iniciaisCasal("Élida", "Ícaro")).toBe("ÉÍ");
  });
});

describe("diasAteCasamento (fuso America/Sao_Paulo)", () => {
  const casamento = new Date("2027-06-12T00:00:00Z"); // DATE do Postgres

  it("conta dias civis até a data", () => {
    expect(diasAteCasamento(casamento, new Date("2026-11-18T15:00:00Z"))).toBe(206);
  });

  it("23h em São Paulo ainda é o mesmo dia (UTC já virou)", () => {
    // 2027-06-11 23:30 em SP = 2027-06-12 02:30 UTC → falta 1 dia, não 0
    expect(diasAteCasamento(casamento, new Date("2027-06-12T02:30:00Z"))).toBe(1);
  });

  it("no dia → 0; depois → negativo; sem data → null", () => {
    expect(diasAteCasamento(casamento, new Date("2027-06-12T15:00:00Z"))).toBe(0);
    expect(diasAteCasamento(casamento, new Date("2027-06-20T15:00:00Z"))).toBe(-8);
    expect(diasAteCasamento(null)).toBeNull();
  });

  it("dataCivilSP", () => {
    expect(dataCivilSP(new Date("2027-01-01T02:00:00Z"))).toBe("2026-12-31");
  });
});

describe("textos", () => {
  it.each([
    [206, "faltam 206 dias"],
    [1, "falta 1 dia"],
    [0, "é hoje!"],
    [-3, "casados! 💍"],
    [null, "defina a data"],
  ])("textoContagem(%s) = %s", (dias, texto) => {
    expect(textoContagem(dias)).toBe(texto);
  });

  it("formatarDataLonga não desloca a data pelo fuso", () => {
    expect(formatarDataLonga(new Date("2027-06-12T00:00:00Z"))).toBe("12 de junho de 2027");
  });
});
