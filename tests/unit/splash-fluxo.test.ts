// Fluxo da splash: login → splash com nomes → Visão Geral; sem splash antes do login.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EVENTO_PAGINA_PRONTA, deveMostrarNaMontagem } from "@/lib/splash";

const ler = (...p: string[]) => readFileSync(join(process.cwd(), "src", "app", ...p), "utf8");

describe("quando a splash aparece ao montar", () => {
  it.each([
    // [montagem inicial?, tipo de navegação, mostra?]
    [false, "navigate", true], // login → Visão Geral (navegação interna): SEMPRE mostra
    [false, "reload", true], //   mesmo que a página de login tenha vindo de um F5
    [false, undefined, true],
    [true, "navigate", true], //  abrir o app já logado direto no painel (celular ou desktop)
    [true, "reload", false], //   F5 no painel: não repete
    [true, "back_forward", false],
  ] as const)("inicial=%s, navegação=%s → %s", (inicial, tipo, esperado) => {
    expect(deveMostrarNaMontagem(inicial, tipo)).toBe(esperado);
  });
});

describe("onde a splash está (e onde não está)", () => {
  it("layout do PAINEL tem a splash com os nomes do casamento + sinal de página pronta", () => {
    const layout = ler("(app)", "layout.tsx");
    expect(layout).toMatch(/<Splash estado=\{estadoDoSplash\(casamento\)\}/);
    expect(layout).toContain("<SinalPaginaPronta />");
    expect(layout).toContain("SCRIPT_SPLASH_INICIO");
  });

  it("o sinal de 'dados' fica DENTRO do Suspense, junto do conteúdo (só monta quando os dados chegam)", () => {
    const layout = ler("(app)", "layout.tsx");
    const suspense = layout.slice(layout.indexOf("<Suspense"), layout.indexOf("</Suspense>"));
    expect(suspense).toContain("{children}");
    expect(suspense).toContain("<SinalPaginaPronta />");
  });

  it("primeiro acesso (sem casal) tem a splash só com a marca", () => {
    const pagina = ler("primeiro-acesso", "page.tsx");
    expect(pagina).toContain('<Splash estado={{ tipo: "marca" }} />');
    expect(pagina).toContain("<SinalPaginaPronta />");
  });

  it.each([
    ["layout raiz", ["layout.tsx"]],
    ["login", ["(auth)", "login", "page.tsx"]],
    ["cadastro", ["(auth)", "cadastro", "page.tsx"]],
    ["layout de login/cadastro", ["(auth)", "layout.tsx"]],
    ["convite", ["convite", "[token]", "page.tsx"]],
  ])("%s NÃO tem splash", (_nome, caminho) => {
    expect(ler(...caminho)).not.toMatch(/<Splash\b/);
  });

  it("evento de página pronta tem nome próprio", () => {
    expect(EVENTO_PAGINA_PRONTA).toBe("mm:pagina-pronta");
  });
});
