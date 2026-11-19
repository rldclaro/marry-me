import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ITENS_DESKTOP, ITENS_EM_BREVE, ITENS_MOBILE, rotaAtiva } from "@/lib/navegacao";

const APP = join(process.cwd(), "src", "app", "(app)");
const arquivoDaRota = (href: string) => join(APP, ...href.split("/").filter(Boolean), "page.tsx");

describe("navegação — itens (spec seção 8 + mockups)", () => {
  it("desktop: Visão Geral, Contratos, Vencimentos, Checklist, Categorias, Configurações", () => {
    expect(ITENS_DESKTOP.map((i) => i.rotulo)).toEqual([
      "Visão Geral", "Contratos", "Vencimentos", "Checklist", "Categorias", "Configurações",
    ]);
  });

  it("mobile: Início, Contratos, Vencimentos, Checklist, Config — sem Categorias", () => {
    expect(ITENS_MOBILE.map((i) => i.rotulo)).toEqual(["Início", "Contratos", "Vencimentos", "Checklist", "Config"]);
    expect(ITENS_MOBILE.some((i) => i.href === "/categorias")).toBe(false);
  });

  it("Necessidades aparece só como 'Em breve' (Fase 2), sem rota", () => {
    expect(ITENS_EM_BREVE.map((i) => i.rotulo)).toEqual(["Necessidades"]);
    expect(existsSync(join(APP, "necessidades"))).toBe(false);
  });

  it.each([...new Set([...ITENS_DESKTOP, ...ITENS_MOBILE].map((i) => i.href))])("a rota %s tem página", (href) => {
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
