// Temas (cor de destaque do casal) — presets de docs/mockups/configuracoes.html.
//
// `amostra` = a cor da bolinha no mockup. `accent` = a cor aplicada no app, escurecida quando
// necessário para ter contraste AA (≥ 4,5:1) com texto branco e como texto sobre fundo claro.
// Na Etapa 8 isto vira o sistema de tokens definitivo (OKLCH, claro/escuro).
export const TEMAS = ["ROSE", "AZUL", "VERDE", "DOURADO"] as const;
export type TemaCor = (typeof TEMAS)[number];

export interface PaletaTema {
  rotulo: string;
  amostra: string;
  accent: string;
  forte: string;
  suave: string;
  tom2: string;
  tom3: string;
}

export const PALETAS: Record<TemaCor, PaletaTema> = {
  ROSE: { rotulo: "Rosé", amostra: "#B0576A", accent: "#B0576A", forte: "#8E4455", suave: "#F3E3E6", tom2: "#C77C78", tom3: "#D8A39A" },
  AZUL: { rotulo: "Azul", amostra: "#378ADD", accent: "#2B6CB0", forte: "#1F5288", suave: "#E3EEF9", tom2: "#4A8AD0", tom3: "#8DB7E6" },
  VERDE: { rotulo: "Verde", amostra: "#3F8F6B", accent: "#2F7A57", forte: "#235D42", suave: "#E1F0E8", tom2: "#4E9874", tom3: "#8DC0A6" },
  DOURADO: { rotulo: "Dourado", amostra: "#C9A27A", accent: "#8A6A3F", forte: "#6B522F", suave: "#F4EBDD", tom2: "#A8875C", tom3: "#C9A27A" },
};

export function ehTema(v: unknown): v is TemaCor {
  return typeof v === "string" && (TEMAS as readonly string[]).includes(v);
}

/** Variáveis CSS que sobrescrevem o accent (as classes bg-accent, text-accent… leem estas variáveis). */
export function variaveisDoTema(tema: string | null | undefined): Record<string, string> {
  const p = PALETAS[ehTema(tema) ? tema : "ROSE"];
  return {
    "--color-accent": p.accent,
    "--color-accent-forte": p.forte,
    "--color-accent-suave": p.suave,
    "--color-accent-2": p.tom2,
    "--color-accent-3": p.tom3,
  };
}

/** Contraste WCAG entre duas cores hex (usado nos testes para garantir AA). */
export function contraste(hex1: string, hex2: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [a, b] = [lum(hex1), lum(hex2)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
