// Aparência (claro/escuro/sistema): preferência por dispositivo, aplicada antes da pintura.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ATRIBUTO_MODO, CHAVE_APARENCIA, MODOS_APARENCIA, PADRAO_APARENCIA, SCRIPT_APARENCIA, aplicarAparencia, ehModoAparencia,
  lerAparencia,
} from "@/lib/aparencia";
import { SELETOR_ESCURO_FORCADO, SELETOR_ESCURO_SISTEMA, gerarCssTokens } from "@/lib/tokens";

const raiz = process.cwd();

function armazenamentoFalso(inicial: Record<string, string> = {}) {
  const dados = new Map(Object.entries(inicial));
  return {
    dados,
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
    removeItem: (k: string) => void dados.delete(k),
  };
}
function htmlFalso(inicial: Record<string, string> = {}) {
  const attrs = new Map(Object.entries(inicial));
  return {
    attrs,
    setAttribute: (k: string, v: string) => void attrs.set(k, v),
    removeAttribute: (k: string) => void attrs.delete(k),
  };
}

describe("preferência de aparência", () => {
  it("três opções; padrão Sistema", () => {
    expect([...MODOS_APARENCIA]).toEqual(["claro", "escuro", "sistema"]);
    expect(PADRAO_APARENCIA).toBe("sistema");
    expect(ehModoAparencia("escuro")).toBe(true);
    expect(ehModoAparencia("roxo")).toBe(false);
  });

  it("lê do armazenamento do dispositivo; ausente/inválido/erro → Sistema", () => {
    expect(lerAparencia(armazenamentoFalso({ [CHAVE_APARENCIA]: "escuro" }))).toBe("escuro");
    expect(lerAparencia(armazenamentoFalso())).toBe("sistema");
    expect(lerAparencia(armazenamentoFalso({ [CHAVE_APARENCIA]: "<script>" }))).toBe("sistema");
    expect(lerAparencia(null)).toBe("sistema");
    expect(lerAparencia({ getItem: () => { throw new Error("bloqueado"); } })).toBe("sistema");
  });

  it("Claro/Escuro: grava e marca o <html>; Sistema: limpa os dois", () => {
    const html = htmlFalso();
    const ls = armazenamentoFalso();
    aplicarAparencia("escuro", html, ls);
    expect([html.attrs.get(ATRIBUTO_MODO), ls.dados.get(CHAVE_APARENCIA)]).toEqual(["escuro", "escuro"]);
    aplicarAparencia("claro", html, ls);
    expect([html.attrs.get(ATRIBUTO_MODO), ls.dados.get(CHAVE_APARENCIA)]).toEqual(["claro", "claro"]);
    aplicarAparencia("sistema", html, ls);
    expect([html.attrs.has(ATRIBUTO_MODO), ls.dados.has(CHAVE_APARENCIA)]).toEqual([false, false]);
  });

  it("sem storage (navegação privada) ainda aplica na página", () => {
    const html = htmlFalso();
    aplicarAparencia("escuro", html, { setItem: () => { throw new Error("cheio"); }, removeItem: () => {} });
    expect(html.attrs.get(ATRIBUTO_MODO)).toBe("escuro");
  });
});

describe("script do <head> (antes da 1ª pintura)", () => {
  // Executa o TEXTO real do script com localStorage/document falsos.
  const rodar = (ls: ReturnType<typeof armazenamentoFalso> | null) => {
    const html = htmlFalso();
    const localStorage = ls ?? { getItem: () => { throw new Error("SecurityError"); } };
    new Function("localStorage", "document", SCRIPT_APARENCIA)(localStorage, { documentElement: html });
    return html.attrs.get(ATRIBUTO_MODO);
  };

  it.each([
    ["escuro", "escuro"],
    ["claro", "claro"],
    ["sistema", undefined],
    ["roxo", undefined], //      valor estranho é ignorado
  ])("salvo %j → data-modo=%j", (salvo, esperado) => {
    expect(rodar(armazenamentoFalso({ [CHAVE_APARENCIA]: salvo }))).toBe(esperado);
  });

  it("nada salvo → Sistema; storage bloqueado → não quebra a página", () => {
    expect(rodar(armazenamentoFalso())).toBeUndefined();
    expect(() => rodar(null)).not.toThrow();
  });

  it("está no <head> do layout raiz, ANTES do conteúdo", () => {
    const layout = readFileSync(join(raiz, "src", "app", "layout.tsx"), "utf8");
    const head = layout.slice(layout.indexOf("<head>"), layout.indexOf("</head>"));
    expect(head).toContain("SCRIPT_APARENCIA");
  });
});

describe("CSS: claro/escuro forçados e Sistema (reusa os tokens da Etapa 8)", () => {
  const css = gerarCssTokens();

  /** Simula qual modo vale para uma combinação (atributo no <html>, sistema escuro?). */
  function modoEfetivo(atributo: "claro" | "escuro" | undefined, sistemaEscuro: boolean): "claro" | "escuro" {
    const casa = (seletor: string) => {
      if (seletor === SELETOR_ESCURO_FORCADO) return atributo === "escuro";
      if (seletor === SELETOR_ESCURO_SISTEMA) return atributo !== "claro";
      throw new Error(`seletor inesperado: ${seletor}`);
    };
    const forcado = css.includes(`${SELETOR_ESCURO_FORCADO} {`) && casa(SELETOR_ESCURO_FORCADO);
    const media = css.slice(css.indexOf("@media (prefers-color-scheme: dark)"));
    const sistema = sistemaEscuro && media.includes(`${SELETOR_ESCURO_SISTEMA} {`) && casa(SELETOR_ESCURO_SISTEMA);
    return forcado || sistema ? "escuro" : "claro";
  }

  it.each([
    // [escolha, sistema escuro?, resultado]
    ["sistema", false, "claro"],
    ["sistema", true, "escuro"], //   padrão: segue o Windows/celular
    ["claro", false, "claro"],
    ["claro", true, "claro"], //      forçado claro vence o sistema escuro
    ["escuro", false, "escuro"], //   forçado escuro vence o sistema claro
    ["escuro", true, "escuro"],
  ] as const)("escolha %s + sistema escuro=%s → %s", (escolha, sistemaEscuro, esperado) => {
    expect(modoEfetivo(escolha === "sistema" ? undefined : escolha, sistemaEscuro)).toBe(esperado);
  });

  it("os dois caminhos escuros aplicam o MESMO conjunto de tokens (e cada preset)", () => {
    const declaracoes = (seletor: string) => {
      const i = css.indexOf(`${seletor} {`);
      return css.slice(i, css.indexOf("}", i)).match(/--color-[\w-]+: [^;]+;/g);
    };
    expect(declaracoes(SELETOR_ESCURO_FORCADO)).toEqual(declaracoes(SELETOR_ESCURO_SISTEMA));
    for (const t of ["ROSE", "AZUL", "VERDE", "DOURADO"]) {
      expect(declaracoes(`${SELETOR_ESCURO_FORCADO} [data-tema="${t}"]`)).toEqual(declaracoes(`${SELETOR_ESCURO_SISTEMA} [data-tema="${t}"]`));
    }
  });
});

describe("é pessoal (dispositivo), não do casal", () => {
  it("não existe no banco nem nas actions do servidor", () => {
    const schema = readFileSync(join(raiz, "prisma", "schema.prisma"), "utf8");
    expect(schema).not.toMatch(/aparencia|modoEscuro|darkMode/i);
    const actions = readFileSync(join(raiz, "src", "app", "(app)", "configuracoes", "actions.ts"), "utf8");
    expect(actions).not.toMatch(/aparencia/i);
  });

  it("Configurações tem a seção Aparência com o seletor", () => {
    const pagina = readFileSync(join(raiz, "src", "app", "(app)", "configuracoes", "page.tsx"), "utf8");
    expect(pagina).toContain("<SeletorAparencia />");
    expect(pagina).toContain("Aparência");
  });
});
