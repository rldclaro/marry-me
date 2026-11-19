// Etapa 6 — onboarding, configurações, temas, convites (regras sem banco).
import { describe, expect, it } from "vitest";
import { interpretarCasamentoForm, valoresDoCasamento } from "@/lib/casamento-form";
import { PALETAS, TEMAS, contraste, ehTema, variaveisDoTema } from "@/lib/temas";
import { destinoSeguro } from "@/lib/redirecionamento";
import { ehRotaPublica } from "@/lib/rotas";
import { gerarToken, hashToken, mascararEmail, tokenPlausivel, MAX_MEMBROS } from "@/server/convites/token";
import { cancelarConvite, criarConvite } from "@/server/dados/convites";
import type { CasamentoAtual } from "@/server/tenant";
import { dbGravador } from "./_fakes";

describe("formulário do casal (onboarding/configurações)", () => {
  const ok = { nomeNoivo1: "  Bárbara  ", nomeNoivo2: "Rildo   Claro", dataCasamento: "2027-06-12", orcamentoPlanejado: "R$ 90.000" };

  it("normaliza nomes, aceita data e orçamento pt-BR", () => {
    const r = interpretarCasamentoForm(ok);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect([r.dados.nomeNoivo1, r.dados.nomeNoivo2, r.dados.dataCasamento]).toEqual(["Bárbara", "Rildo Claro", "2027-06-12"]);
    expect(r.dados.orcamentoPlanejado?.toFixed(2)).toBe("90000.00");
  });

  it("data e orçamento são opcionais (definir depois)", () => {
    const r = interpretarCasamentoForm({ ...ok, dataCasamento: "", orcamentoPlanejado: " " });
    expect(r.ok && [r.dados.dataCasamento, r.dados.orcamentoPlanejado]).toEqual([null, null]);
  });

  it.each([
    ["nomeNoivo1", { nomeNoivo1: " " }],
    ["nomeNoivo2", { nomeNoivo2: "x".repeat(61) }],
    ["dataCasamento", { dataCasamento: "2027-02-30" }],
    ["orcamentoPlanejado", { orcamentoPlanejado: "noventa mil" }],
    ["orcamentoPlanejado", { orcamentoPlanejado: "0" }],
    ["orcamentoPlanejado", { orcamentoPlanejado: "10.000.000.000,00" }],
  ])("erro em %s", (campo, mudanca) => {
    const r = interpretarCasamentoForm({ ...ok, ...mudanca });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.erros)).toContain(campo);
  });

  it("ida e volta: valores do banco → formulário → mesmos dados", () => {
    const v = valoresDoCasamento({
      nomeNoivo1: "Bárbara",
      nomeNoivo2: "Rildo",
      dataCasamento: new Date("2027-06-12T00:00:00Z"),
      orcamentoPlanejado: { toString: () => "90000.5" },
    });
    expect(v).toEqual({ nomeNoivo1: "Bárbara", nomeNoivo2: "Rildo", dataCasamento: "2027-06-12", orcamentoPlanejado: "90000,50" });
    const r = interpretarCasamentoForm(v);
    expect(r.ok && r.dados.orcamentoPlanejado?.toFixed(2)).toBe("90000.50");
  });
});

describe("temas", () => {
  it("4 presets do mockup, padrão Rosé", () => {
    expect(TEMAS.map((t) => PALETAS[t].amostra)).toEqual(["#B0576A", "#378ADD", "#3F8F6B", "#C9A27A"]);
    expect(variaveisDoTema(null)["--color-accent"]).toBe("#B0576A");
    expect(variaveisDoTema("INVALIDO")["--color-accent"]).toBe("#B0576A");
    expect(ehTema("AZUL")).toBe(true);
  });

  it.each(TEMAS)("%s: accent tem contraste AA (≥ 4,5:1) com texto branco (botões) e texto forte sobre o suave", (t) => {
    const p = PALETAS[t];
    expect(contraste(p.accent, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contraste(p.forte, p.suave)).toBeGreaterThanOrEqual(4.5); // texto forte sobre fundo suave (selos)
  });

  it.each(TEMAS.filter((t) => t !== "ROSE"))("%s: accent como texto sobre o fundo marfim também é AA", (t) => {
    expect(contraste(PALETAS[t].accent, "#FAF7F3")).toBeGreaterThanOrEqual(4.5);
  });

  it("PENDÊNCIA CONHECIDA (Etapa 8): Rosé do mockup como texto sobre o marfim fica em 4,45:1 — pouco abaixo de AA", () => {
    // Cor de marca vinda do mockup; não alterada sem decisão do casal. A Etapa 8 (tokens/WCAG) resolve.
    const c = contraste(PALETAS.ROSE.accent, "#FAF7F3");
    expect(c).toBeGreaterThan(4.4);
    expect(c).toBeLessThan(4.5);
  });
});

describe("redirecionamento seguro após login (?de=)", () => {
  it.each([
    ["/convite/abc", "/convite/abc"],
    ["/contratos?x=1", "/contratos?x=1"],
    [undefined, "/"],
    ["", "/"],
    ["https://malicioso.com", "/"],
    ["//malicioso.com", "/"],
    ["/\\malicioso.com", "/"],
    ["/javascript:alert(1)", "/"],
    ["javascript:alert(1)", "/"],
    ["/ok\r\nSet-Cookie: x", "/"],
  ])("%j → %s", (de, esperado) => {
    expect(destinoSeguro(de)).toBe(esperado);
  });

  it("/convite é rota pública (o convidado pode não ter conta)", () => {
    expect(ehRotaPublica("/convite/abc")).toBe(true);
  });
});

describe("token de convite", () => {
  it("token aleatório de 43 caracteres; no banco vai só o hash SHA-256", () => {
    const a = gerarToken();
    const b = gerarToken();
    expect(tokenPlausivel(a.token)).toBe(true);
    expect(a.token).not.toBe(b.token);
    expect(a.hash).toBe(hashToken(a.token));
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.hash).not.toContain(a.token);
  });

  it("tokens implausíveis são recusados antes de consultar o banco", () => {
    for (const t of [undefined, "", "abc", "a".repeat(44), "x".repeat(42) + "!", 123]) expect(tokenPlausivel(t)).toBe(false);
  });

  it("e-mail mascarado", () => {
    expect(mascararEmail("barbara@gmail.com")).toBe("b•••••a@gmail.com");
    expect(mascararEmail("ab@x.com")).toBe("a•••@x.com");
  });
});

describe("regras de criação/cancelamento de convite (banco falso)", () => {
  const owner = { userId: "u1", casamentoId: "CASAMENTO_A", papel: "OWNER" } as CasamentoAtual;
  const parceiro = { ...owner, userId: "u2", papel: "PARCEIRO" } as CasamentoAtual;
  const membro = (email: string) => ({ user: { email } });

  it("só o OWNER cria e cancela (PARCEIRO não toca no banco)", async () => {
    const { db, chamadas } = dbGravador();
    expect(await criarConvite(db, parceiro, "x@y.com")).toEqual({ ok: false, motivo: "SOMENTE_OWNER" });
    expect(await cancelarConvite(db, parceiro, "C1")).toBe(false);
    expect(chamadas).toEqual([]);
  });

  it("não convida quem já é membro nem com o casal completo", async () => {
    const um = dbGravador({ "membership.findMany": [membro("dono@x.com")] });
    expect(await criarConvite(um.db, owner, "dono@x.com")).toEqual({ ok: false, motivo: "JA_E_MEMBRO" });
    const dois = dbGravador({ "membership.findMany": Array.from({ length: MAX_MEMBROS }, (_, i) => membro(`m${i}@x.com`)) });
    expect(await criarConvite(dois.db, owner, "novo@x.com")).toEqual({ ok: false, motivo: "CASAL_COMPLETO" });
  });

  it("cancela pendentes anteriores do MESMO casamento e grava só o hash, válido por 7 dias", async () => {
    const { db, chamadas } = dbGravador({ "membership.findMany": [membro("dono@x.com")] });
    const agora = new Date("2026-11-19T12:00:00Z");
    const r = await criarConvite(db, owner, "parceiro@x.com", agora);
    expect(r.ok).toBe(true);
    if (!r.ok) return;

    const [, cancelar, criar] = chamadas;
    expect(cancelar).toMatchObject({ model: "convite", metodo: "updateMany", args: { where: { casamentoId: "CASAMENTO_A", aceitoEm: null, canceladoEm: null } } });
    expect(criar.args.data).toMatchObject({ casamentoId: "CASAMENTO_A", email: "parceiro@x.com", criadoPorId: "u1", tokenHash: hashToken(r.token) });
    expect(JSON.stringify(criar.args.data)).not.toContain(r.token);
    expect(r.expiraEm.toISOString()).toBe("2026-11-26T12:00:00.000Z");
  });
});
