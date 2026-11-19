// DESIGN TOKENS — fonte única das cores do app (spec §10).
//
// Dois grupos, nunca misturados:
//  • ACCENT  → cor de marca do casal; customizável (4 presets). Trocar o preset muda o app inteiro.
//  • STATUS  → FIXO pelo sistema, nunca customizável: pago = verde, a vencer = âmbar, vencida = vermelho.
// Mais os NEUTROS (fundos, bordas, textos) e a paleta fixa da SPLASH.
//
// Tudo em OKLCH, com versão CLARA e ESCURA (segue a preferência do sistema).
// Os valores foram calculados para WCAG AA (texto ≥ 4,5:1) — os testes verificam cada par.
// O CSS (src/app/tokens.css) é GERADO daqui: `npm run tokens` — automático antes de dev, build
// (inclusive na Vercel) e test (predev/prebuild/pretest). O arquivo gerado não vai para o git.
import type { Oklch } from "./cor.ts";
import type { TemaCor } from "./temas.ts";

export type Modo = "claro" | "escuro";

export const NOMES_NEUTROS = ["fundo", "superficie", "borda", "divisor", "hover", "chip", "texto", "texto-2", "suave", "apagado"] as const;
export type Neutro = (typeof NOMES_NEUTROS)[number];

export const NOMES_STATUS = ["pago", "pago-suave", "avencer", "avencer-suave", "vencido", "vencido-suave"] as const;
export type Status = (typeof NOMES_STATUS)[number];

/**
 * accent        → PREENCHIMENTOS (botões, barras, avatar, ícones) — é a cor de marca
 * accent-forte  → preenchimento no hover/ativo (mais escuro)
 * accent-texto  → TEXTO na cor do casal (tom ajustado para contraste AA sobre os fundos)
 * accent-suave  → fundo tingido (selos, item ativo do menu)
 * accent-2/3    → tons secundários de barras (gráficos de categoria, gradiente)
 * sobre-accent  → texto em cima de um preenchimento accent
 */
export const NOMES_ACCENT = ["accent", "accent-forte", "accent-texto", "accent-suave", "accent-2", "accent-3", "sobre-accent"] as const;
export type TokenAccent = (typeof NOMES_ACCENT)[number];

export const NEUTROS: Record<Modo, Record<Neutro, Oklch>> = {
  claro: {
    fundo: [0.977, 0.006, 75.4], //    marfim do mockup (#FAF7F3)
    superficie: [1, 0, 0],
    borda: [0.922, 0.016, 73.7],
    divisor: [0.935, 0.014, 67.7],
    hover: [0.956, 0.013, 63.9],
    chip: [0.967, 0.011, 45.7],
    texto: [0.244, 0.011, 60.9],
    "texto-2": [0.448, 0.017, 64],
    suave: [0.512, 0.016, 64.2], //    era #8B827A (3,6:1) → escurecido para AA
    apagado: [0.52, 0.018, 67.5], //   era #B3A99F (2,3:1) → escurecido para AA
  },
  escuro: {
    fundo: [0.17, 0.008, 60],
    superficie: [0.215, 0.009, 60],
    borda: [0.33, 0.012, 60],
    divisor: [0.28, 0.01, 60],
    hover: [0.255, 0.01, 60],
    chip: [0.255, 0.014, 45],
    texto: [0.95, 0.008, 70],
    "texto-2": [0.84, 0.012, 65],
    suave: [0.678, 0.014, 64],
    apagado: [0.67, 0.014, 66],
  },
};

/** STATUS — fixo pelo sistema (não depende do preset do casal). Mesmo token serve para texto e preenchimento. */
export const STATUS: Record<Modo, Record<Status, Oklch>> = {
  claro: {
    pago: [0.5, 0.097, 161.7],
    "pago-suave": [0.944, 0.016, 166.7],
    avencer: [0.517, 0.111, 72.1],
    "avencer-suave": [0.946, 0.027, 83.5],
    vencido: [0.501, 0.178, 28.7],
    "vencido-suave": [0.937, 0.026, 26.5],
  },
  escuro: {
    pago: [0.7, 0.12, 160],
    "pago-suave": [0.29, 0.045, 160],
    avencer: [0.74, 0.12, 75],
    "avencer-suave": [0.3, 0.05, 75],
    vencido: [0.682, 0.15, 27],
    "vencido-suave": [0.29, 0.06, 27],
  },
};

const BRANCO: Oklch = [1, 0, 0];

/** ACCENT — os 4 presets do casal, claro e escuro. O Rosé de marca (#B0576A) é o preenchimento. */
export const ACCENT: Record<TemaCor, Record<Modo, Record<TokenAccent, Oklch>>> = {
  ROSE: {
    claro: {
      accent: [0.57, 0.117, 8], //        = #B0576A (mockup), só para preenchimentos
      "accent-forte": [0.5, 0.117, 8],
      "accent-texto": [0.524, 0.117, 8], // rosé mais escuro para TEXTO (AA sobre o marfim)
      "accent-suave": [0.935, 0.029, 8],
      "accent-2": [0.66, 0.094, 20],
      "accent-3": [0.76, 0.064, 26],
      "sobre-accent": BRANCO,
    },
    escuro: {
      accent: [0.57, 0.117, 8],
      "accent-forte": [0.5, 0.117, 8],
      "accent-texto": [0.72, 0.094, 8],
      "accent-suave": [0.29, 0.05, 8],
      "accent-2": [0.64, 0.099, 20],
      "accent-3": [0.71, 0.076, 26],
      "sobre-accent": BRANCO,
    },
  },
  AZUL: {
    claro: {
      accent: [0.557, 0.149, 251.5],
      "accent-forte": [0.487, 0.14, 251.5],
      "accent-texto": [0.513, 0.149, 251.5],
      "accent-suave": [0.935, 0.03, 251.5],
      "accent-2": [0.647, 0.119, 263.5],
      "accent-3": [0.747, 0.082, 269.5],
      "sobre-accent": BRANCO,
    },
    escuro: {
      accent: [0.557, 0.149, 251.5],
      "accent-forte": [0.487, 0.14, 251.5],
      "accent-texto": [0.72, 0.119, 251.5],
      "accent-suave": [0.29, 0.05, 251.5],
      "accent-2": [0.627, 0.127, 263.5],
      "accent-3": [0.697, 0.097, 269.5],
      "sobre-accent": BRANCO,
    },
  },
  VERDE: {
    claro: {
      accent: [0.544, 0.097, 161.7],
      "accent-forte": [0.474, 0.097, 161.7],
      "accent-texto": [0.5, 0.097, 161.7],
      "accent-suave": [0.935, 0.024, 161.7],
      "accent-2": [0.634, 0.078, 173.7],
      "accent-3": [0.734, 0.053, 179.7],
      "sobre-accent": BRANCO,
    },
    escuro: {
      accent: [0.544, 0.097, 161.7],
      "accent-forte": [0.474, 0.097, 161.7],
      "accent-texto": [0.72, 0.078, 161.7],
      "accent-suave": [0.29, 0.044, 161.7],
      "accent-2": [0.614, 0.082, 173.7],
      "accent-3": [0.684, 0.063, 179.7],
      "sobre-accent": BRANCO,
    },
  },
  DOURADO: {
    claro: {
      accent: [0.56, 0.071, 67.1],
      "accent-forte": [0.49, 0.071, 67.1],
      "accent-texto": [0.514, 0.071, 67.1],
      "accent-suave": [0.935, 0.018, 67.1],
      "accent-2": [0.65, 0.057, 79.1],
      "accent-3": [0.75, 0.039, 85.1],
      "sobre-accent": BRANCO,
    },
    escuro: {
      accent: [0.56, 0.071, 67.1],
      "accent-forte": [0.49, 0.071, 67.1],
      "accent-texto": [0.72, 0.057, 67.1],
      "accent-suave": [0.29, 0.032, 67.1],
      "accent-2": [0.63, 0.06, 79.1],
      "accent-3": [0.7, 0.046, 85.1],
      "sobre-accent": BRANCO,
    },
  },
};

/** Splash — paleta fixa (spec §7), igual nos dois modos. */
export const SPLASH: Record<"vinho" | "dourado" | "creme", Oklch> = {
  vinho: [0.277, 0.051, 351.5], //   #3B1D2B
  dourado: [0.791, 0.068, 67.3], //  #D9B38C
  creme: [0.947, 0.016, 58.6], //    #F6EBE3
};

/** Opacidades usadas em textos da splash (creme/xx sobre o vinho). */
export const OPACIDADES_TEXTO_SPLASH = { rotulo: 0.75, slogan: 0.8 } as const;

export const TEMA_PADRAO: TemaCor = "ROSE";

// ── Geração do CSS ─────────────────────────────────────────────────────────────────────────
const n = (v: number) => String(Math.round(v * 1000) / 1000);
export const oklchCss = ([L, C, h]: Oklch) => `oklch(${n(L)} ${n(C)} ${n(h)})`;
const decl = (nome: string, cor: Oklch, recuo = "  ") => `${recuo}--color-${nome}: ${oklchCss(cor)};`;
const bloco = (o: Record<string, Oklch>, recuo = "  ") => Object.entries(o).map(([k, v]) => decl(k, v, recuo)).join("\n");

export function gerarCssTokens(): string {
  const temasSecundarios = (Object.keys(ACCENT) as TemaCor[]).filter((t) => t !== TEMA_PADRAO);
  return [
    "/* GERADO por `npm run tokens` a partir de src/lib/tokens.ts — NÃO edite à mão. */",
    "",
    "/* Modo CLARO + tema padrão (Rosé). @theme gera as classes do Tailwind (bg-accent, text-pago…). */",
    "@theme {",
    "  /* neutros */",
    bloco(NEUTROS.claro),
    "  /* status — fixos, nunca customizáveis */",
    bloco(STATUS.claro),
    "  /* accent — cor do casal (preset padrão) */",
    bloco(ACCENT[TEMA_PADRAO].claro),
    "  /* splash — paleta fixa */",
    bloco(SPLASH),
    "}",
    "",
    ":root {",
    "  color-scheme: light;",
    "}",
    "",
    "/* Presets do casal (modo claro). O layout do painel aplica data-tema=\"…\". */",
    ...temasSecundarios.flatMap((t) => [`[data-tema="${t}"] {`, bloco(ACCENT[t].claro), "}"]),
    "",
    "",
    "/* Modo ESCURO forçado (Configurações → Aparência → Escuro; salvo por dispositivo). */",
    ...blocosEscuros(SELETOR_ESCURO_FORCADO, ""),
    "",
    "/* Modo ESCURO pelo sistema (Aparência → Sistema, o padrão) — a menos que a pessoa tenha forçado Claro. */",
    "@media (prefers-color-scheme: dark) {",
    ...blocosEscuros(SELETOR_ESCURO_SISTEMA, "  "),
    "}",
    "",
  ].join("\n");
}

/** <html data-modo="escuro"> */
export const SELETOR_ESCURO_FORCADO = ':root[data-modo="escuro"]';
/** Sistema escuro, exceto quando o usuário forçou o claro. */
export const SELETOR_ESCURO_SISTEMA = ':root:not([data-modo="claro"])';

function blocosEscuros(raiz: string, r: string): string[] {
  const dentro = `${r}  `;
  return [
    `${r}${raiz} {`,
    `${dentro}color-scheme: dark;`,
    bloco(NEUTROS.escuro, dentro),
    bloco(STATUS.escuro, dentro),
    bloco(ACCENT[TEMA_PADRAO].escuro, dentro),
    `${r}}`,
    // Presets: seletor mais específico que o do modo claro ([data-tema]) → vence sem depender da ordem.
    ...(Object.keys(ACCENT) as TemaCor[]).flatMap((t) => [`${r}${raiz} [data-tema="${t}"] {`, bloco(ACCENT[t].escuro, dentro), `${r}}`]),
  ];
}
