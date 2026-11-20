import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ITENS_DESKTOP, ITENS_EM_BREVE, ITENS_MAIS, ITENS_MOBILE, maisAtivo, rotaAtiva } from "@/lib/navegacao";

const APP = join(process.cwd(), "src", "app", "(app)");
const arquivoDaRota = (href: string) => join(APP, ...href.split("/").filter(Boolean), "page.tsx");

describe("navegação — itens (spec seção 8 + mockups)", () => {
  it("desktop: Visão Geral, Contratos, Vencimentos, Convidados, Checklist, Necessidades, Categorias, Configurações", () => {
    expect(ITENS_DESKTOP.map((i) => i.rotulo)).toEqual([
      "Visão Geral", "Contratos", "Vencimentos", "Convidados", "Checklist", "Necessidades", "Categorias", "Configurações",
    ]);
  });

  it("mobile: Início, Contratos, Vencimentos, Convidados + Mais (Checklist, Necessidades, Categorias, Configurações)", () => {
    expect(ITENS_MOBILE.map((i) => i.rotulo)).toEqual(["Início", "Contratos", "Vencimentos", "Convidados"]);
    expect(ITENS_MAIS.map((i) => i.rotulo)).toEqual(["Checklist", "Necessidades", "Categorias", "Configurações"]);
  });

  it("mobile + Mais alcança TODAS as telas da sidebar (nada fica sem caminho no celular)", () => {
    const celular = [...ITENS_MOBILE, ...ITENS_MAIS].map((i) => i.href).sort();
    expect(celular).toEqual(ITENS_DESKTOP.map((i) => i.href).sort());
  });

  it.each([
    ["/checklist", true],
    ["/configuracoes/casal", true],
    ["/categorias", true],
    ["/necessidades", true],
    ["/convidados", false],
    ["/", false],
  ])("Mais destacado em %s? %s", (pathname, esperado) => {
    expect(maisAtivo(pathname)).toBe(esperado);
  });

  it("Necessidades saiu do 'Em breve' (Etapa 11): agora é tela de verdade", () => {
    expect(ITENS_EM_BREVE).toEqual([]);
    expect(existsSync(join(APP, "necessidades", "page.tsx"))).toBe(true);
  });

  it.each([...new Set([...ITENS_DESKTOP, ...ITENS_MOBILE, ...ITENS_MAIS].map((i) => i.href))])("a rota %s tem página", (href) => {
    expect(existsSync(arquivoDaRota(href)), arquivoDaRota(href)).toBe(true);
  });
});

describe("rotaAtiva", () => {
  it.each([
    ["/", "/", true],
    ["/contratos", "/", false],
    ["/contratos", "/contratos", true],
    ["/contratos/", "/contratos", true],
    ["/contratos/abc", "/contratos", true],
    ["/contratosx", "/contratos", false],
    ["/vencimentos", "/contratos", false],
  ])("pathname %s × href %s → %s", (pathname, href, esperado) => {
    expect(rotaAtiva(pathname, href)).toBe(esperado);
  });
});

describe("todas as páginas do app logado exigem o contexto do casamento", () => {
  function paginas(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
      d.isDirectory() ? paginas(join(dir, d.name)) : d.name === "page.tsx" ? [join(dir, d.name)] : [],
    );
  }

  it.each(paginas(APP).map((p) => [p.slice(APP.length) || "/", p]))("%s chama exigirContextoDaPagina()", (_r, arquivo) => {
    expect(readFileSync(arquivo, "utf8")).toMatch(/await exigirContextoDaPagina\(\)/);
  });

  it("o layout do shell também exige", () => {
    expect(readFileSync(join(APP, "layout.tsx"), "utf8")).toMatch(/await exigirContextoDaPagina\(\)/);
  });
});
