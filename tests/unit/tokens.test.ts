// Etapa 8 — design tokens: WCAG AA em TODOS os textos, nos dois modos e nos 4 presets;
// accent (customizável) × status (fixo); CSS gerado em dia; nenhuma cor fora dos tokens.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ACCENT, NEUTROS, NOMES_ACCENT, NOMES_NEUTROS, NOMES_STATUS, OPACIDADES_TEXTO_SPLASH, SPLASH, STATUS, gerarCssTokens,
  type Modo,
} from "@/lib/tokens";
import { contraste, contrasteSrgb, dentroDoSrgb, hexParaSrgb, oklchParaSrgb, sobrepor, type Oklch } from "@/lib/cor";
import { TEMAS } from "@/lib/temas";

const AA = 4.5;
const MODOS: Modo[] = ["claro", "escuro"];
const raiz = process.cwd();

describe("matemática de cor (sanidade)", () => {
  it("contraste conhecido: preto × branco = 21; cinza #777 × branco ≈ 4,48", () => {
    expect(contraste([0, 0, 0], [1, 0, 0])).toBeCloseTo(21, 1);
    expect(contrasteSrgb(hexParaSrgb("#777777"), hexParaSrgb("#FFFFFF"))).toBeCloseTo(4.48, 2);
  });

  it("OKLCH do Rosé de marca corresponde ao hex do mockup (#B0576A)", () => {
    const [r, g, b] = oklchParaSrgb(ACCENT.ROSE.claro.accent).map((c) => Math.round(c * 255));
    const [er, eg, eb] = hexParaSrgb("#B0576A").map((c) => Math.round(c * 255));
    expect(Math.abs(r - er) + Math.abs(g - eg) + Math.abs(b - eb)).toBeLessThanOrEqual(3);
  });
});

describe("CSS gerado", () => {
  // O arquivo é gerado (não versionado). `npm test` roda `pretest` → `npm run tokens` antes.
  const caminhoCss = join(raiz, "src", "app", "tokens.css");
  const css = existsSync(caminhoCss) ? readFileSync(caminhoCss, "utf8") : gerarCssTokens();

  it("src/app/tokens.css está em dia com src/lib/tokens.ts (rode `npm run tokens`)", () => {
    expect(existsSync(caminhoCss), "tokens.css não existe — rode `npm run tokens`").toBe(true);
    expect(css.replace(/\r\n/g, "\n")).toBe(gerarCssTokens());
  });

  it("nunca falta: é gerado antes de dev, build e test, e fica fora do git (sem cópia desatualizada)", () => {
    const pkg = JSON.parse(readFileSync(join(raiz, "package.json"), "utf8"));
    expect(pkg.scripts.tokens).toBe("node scripts/gerar-tokens.ts");
    for (const gancho of ["predev", "prebuild", "pretest"]) expect(pkg.scripts[gancho]).toBe("npm run tokens");
    expect(pkg.engines?.node).toMatch(/22\.18/); // Node que roda .ts direto (gerador e seed)
    expect(readFileSync(join(raiz, ".gitignore"), "utf8")).toMatch(/^\/src\/app\/tokens\.css$/m);
  });

  it("globals.css importa os tokens e não define mais cores à mão", () => {
    const globals = readFileSync(join(raiz, "src", "app", "globals.css"), "utf8");
    expect(globals).toContain('@import "./tokens.css"');
    expect(globals).not.toMatch(/--color-[\w-]+\s*:/);
  });

  it("tem modo escuro (prefers-color-scheme) com TODOS os neutros e status, e um bloco por preset", () => {
    const escuro = css.slice(css.indexOf("@media (prefers-color-scheme: dark)"));
    for (const nome of [...NOMES_NEUTROS, ...NOMES_STATUS, ...NOMES_ACCENT]) expect(escuro).toContain(`--color-${nome}:`);
    for (const t of TEMAS) expect(escuro).toContain(`[data-tema="${t}"]`);
    expect(css).toContain("color-scheme: dark");
  });

  it("STATUS é fixo: os blocos de preset (data-tema) só mexem em accent", () => {
    const blocos = [...css.matchAll(/\[data-tema="\w+"\] \{([^}]*)\}/g)].map((m) => m[1]);
    // claro (sem o padrão) + escuro forçado + escuro pelo sistema
    expect(blocos.length).toBe(TEMAS.length - 1 + TEMAS.length * 2);
    for (const b of blocos) {
      const nomes = [...b.matchAll(/--color-([\w-]+):/g)].map((m) => m[1]);
      expect(nomes.sort()).toEqual([...NOMES_ACCENT].sort());
    }
  });
});

describe("tokens válidos", () => {
  const todas: [string, Oklch][] = [
    ...MODOS.flatMap((m) => Object.entries(NEUTROS[m]).map(([k, v]) => [`${m}.${k}`, v] as [string, Oklch])),
    ...MODOS.flatMap((m) => Object.entries(STATUS[m]).map(([k, v]) => [`${m}.${k}`, v] as [string, Oklch])),
    ...TEMAS.flatMap((t) => MODOS.flatMap((m) => Object.entries(ACCENT[t][m]).map(([k, v]) => [`${t}.${m}.${k}`, v] as [string, Oklch]))),
    ...Object.entries(SPLASH).map(([k, v]) => [`splash.${k}`, v] as [string, Oklch]),
  ];

  it.each(todas)("%s está dentro do gamut sRGB (cor igual em qualquer tela)", (_n, cor) => {
    expect(dentroDoSrgb(cor)).toBe(true);
  });

  it.each(MODOS)("status no modo %s: pago = verde, a vencer = âmbar, vencida = vermelho", (m) => {
    const h = (c: Oklch) => c[2];
    expect(h(STATUS[m].pago)).toBeGreaterThan(140);
    expect(h(STATUS[m].pago)).toBeLessThan(175);
    expect(h(STATUS[m].avencer)).toBeGreaterThan(55);
    expect(h(STATUS[m].avencer)).toBeLessThan(90);
    expect(h(STATUS[m].vencido)).toBeGreaterThan(15);
    expect(h(STATUS[m].vencido)).toBeLessThan(40);
  });
});

/** Gera os pares [descrição, texto, fundo] que aparecem na interface. */
function paresDeTexto(): [string, Oklch, Oklch][] {
  const pares: [string, Oklch, Oklch][] = [];
  for (const m of MODOS) {
    const N = NEUTROS[m];
    const S = STATUS[m];
    const fundosNeutros = { fundo: N.fundo, superficie: N.superficie, divisor: N.divisor, hover: N.hover, chip: N.chip };
    const suavesStatus = { "pago-suave": S["pago-suave"], "avencer-suave": S["avencer-suave"], "vencido-suave": S["vencido-suave"] };

    for (const t of TEMAS) {
      const A = ACCENT[t][m];
      const fundos = { ...fundosNeutros, ...suavesStatus, "accent-suave": A["accent-suave"] };
      // textos neutros em qualquer fundo
      for (const texto of ["texto", "texto-2", "suave", "apagado"] as const)
        for (const [nf, f] of Object.entries(fundos)) pares.push([`${t}/${m}: ${texto} sobre ${nf}`, N[texto], f]);
      // texto na cor do casal
      for (const [nf, f] of Object.entries({ ...fundosNeutros, "accent-suave": A["accent-suave"] }))
        pares.push([`${t}/${m}: accent-texto sobre ${nf}`, A["accent-texto"], f]);
      // texto sobre o preenchimento (botões, avatar) e no hover
      pares.push([`${t}/${m}: sobre-accent sobre accent`, A["sobre-accent"], A.accent]);
      pares.push([`${t}/${m}: sobre-accent sobre accent-forte`, A["sobre-accent"], A["accent-forte"]]);
    }
    // status como texto: sobre fundos neutros e sobre o próprio "suave" (selos)
    for (const s of ["pago", "avencer", "vencido"] as const)
      for (const [nf, f] of Object.entries({ ...fundosNeutros, [`${s}-suave`]: S[`${s}-suave`] }))
        pares.push([`${m}: ${s} sobre ${nf}`, S[s], f]);
  }
  return pares;
}

describe("WCAG AA (≥ 4,5:1) em TODOS os textos — claro e escuro, 4 presets", () => {
  it.each(paresDeTexto())("%s", (_n, texto, fundo) => {
    expect(contraste(texto, fundo)).toBeGreaterThanOrEqual(AA);
  });

  it("pendência da Etapa 6 resolvida: texto em rosé sobre o marfim ≥ 4,5 (e o rosé de marca fica para preenchimentos)", () => {
    const { accent, "accent-texto": texto } = ACCENT.ROSE.claro;
    expect(contraste(texto, NEUTROS.claro.fundo)).toBeGreaterThanOrEqual(AA);
    expect(contraste(accent, NEUTROS.claro.fundo)).toBeLessThan(AA); // por isso o accent NÃO é usado como texto
    expect(texto[0]).toBeLessThan(accent[0]); // mesmo matiz, tom mais escuro
    expect(texto[2]).toBe(accent[2]);
  });

  it("splash (paleta fixa): nomes, marca e textos semitransparentes legíveis sobre o vinho", () => {
    const { vinho, dourado, creme } = SPLASH;
    expect(contraste(creme, vinho)).toBeGreaterThanOrEqual(AA);
    expect(contraste(dourado, vinho)).toBeGreaterThanOrEqual(AA);
    for (const alfa of Object.values(OPACIDADES_TEXTO_SPLASH)) {
      expect(contrasteSrgb(sobrepor(creme, alfa, vinho), oklchParaSrgb(vinho))).toBeGreaterThanOrEqual(AA);
    }
    const splash = readFileSync(join(raiz, "src", "components", "splash", "splash.tsx"), "utf8");
    expect(splash).toContain(`text-creme/${OPACIDADES_TEXTO_SPLASH.rotulo * 100}`);
    expect(splash).toContain(`text-creme/${OPACIDADES_TEXTO_SPLASH.slogan * 100}`);
    expect(splash).not.toMatch(/text-creme\/(?!75\b|80\b)\d+/);
  });
});

describe("nenhuma cor fora dos tokens", () => {
  const permitidas = new Set<string>([...NOMES_NEUTROS, ...NOMES_STATUS, ...NOMES_ACCENT, ...Object.keys(SPLASH), "transparent", "current", "inherit"]);

  function arquivos(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
      d.isDirectory() ? arquivos(join(dir, d.name)) : /\.tsx?$/.test(d.name) ? [join(dir, d.name)] : [],
    );
  }

  it("classes de cor do Tailwind (text/bg/border/from/to/…) só usam tokens semânticos", () => {
    const fora: string[] = [];
    const re = /(?<![\w-])(?:[a-z-]+:)*(?:text|bg|border|from|via|to|ring|outline|fill|stroke|divide|decoration|placeholder|caret|accent-color)-([a-z][a-z0-9-]*)(?:\/\d+)?(?![\w-])/g;
    const naoCor = /^(xs|sm|base|lg|xl|\dxl|left|right|center|justify|start|end|top|bottom|x|y|t|b|l|r|s|e|0|1|2|4|8|none|solid|dashed|dotted|double|hidden|collapse|separate|wrap|nowrap|balance|pretty|ellipsis|clip|linear-to-r|linear-to-b|clip-text|fixed|local|scroll|cover|contain|auto|repeat|no-repeat|origin|opacity|shadow|blend|offset|inset|current|transparent)(-.+)?$/;
    for (const f of arquivos(join(raiz, "src"))) {
      if (f.endsWith("tokens.ts") || f.endsWith("cor.ts")) continue;
      for (const m of readFileSync(f, "utf8").matchAll(re)) {
        const nome = m[1];
        if (naoCor.test(nome) || /^\[/.test(nome)) continue;
        if (!permitidas.has(nome)) fora.push(`${f.slice(raiz.length)}: ${m[0]}`);
      }
    }
    expect(fora).toEqual([]);
  });
});
