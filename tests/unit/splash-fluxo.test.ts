// Fluxo da splash: login → splash com nomes → Visão Geral; sem splash antes do login.
import { readFileSync, readdirSync } from "node:fs";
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

  it("React 19: nenhum <script> inline fora do <head> do layout raiz (lá ele só existe no HTML inicial)", () => {
    const arquivos = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
        d.isDirectory() ? arquivos(join(dir, d.name)) : /\.tsx$/.test(d.name) ? [join(dir, d.name)] : [],
      );
    const raizSrc = join(process.cwd(), "src");
    const comScript: string[] = [];
    for (const f of arquivos(raizSrc)) {
      const codigo = readFileSync(f, "utf8").replace(/\/\/.*$|\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\}/gm, "");
      if (!/<script\b/.test(codigo)) continue;
      if (f === join(raizSrc, "app", "layout.tsx")) {
        // Todos os <script> do layout raiz estão dentro do <head>, como filhos diretos.
        const head = codigo.slice(codigo.indexOf("<head>"), codigo.indexOf("</head>"));
        const total = (codigo.match(/<script\b/g) ?? []).length;
        const noHead = (head.match(/<script\b/g) ?? []).length;
        if (total !== noHead) comScript.push(`${f}: <script> fora do <head>`);
      } else {
        comScript.push(f.slice(raizSrc.length));
      }
    }
    expect(comScript).toEqual([]);
  });

  it("os scripts do <head> são o de aparência (claro/escuro) e o anti-flash da splash", () => {
    const layout = ler("layout.tsx");
    const head = layout.slice(layout.indexOf("<head>"), layout.indexOf("</head>"));
    expect(head).toContain("__html: SCRIPT_APARENCIA");
    expect(head).toContain("__html: SCRIPT_SPLASH_PULAR");
  });

  it("evento de página pronta tem nome próprio", () => {
    expect(EVENTO_PAGINA_PRONTA).toBe("mm:pagina-pronta");
  });
});
