// Presets de tema do casal (mockup configuracoes.html).
// As CORES aplicadas no app (claro/escuro, com contraste AA) vivem em src/lib/tokens.ts;
// aqui fica só a lista, o rótulo e a cor da bolinha do seletor.
export const TEMAS = ["ROSE", "AZUL", "VERDE", "DOURADO"] as const;
export type TemaCor = (typeof TEMAS)[number];

export const PALETAS: Record<TemaCor, { rotulo: string; amostra: string }> = {
  ROSE: { rotulo: "Rosé", amostra: "#B0576A" },
  AZUL: { rotulo: "Azul", amostra: "#378ADD" },
  VERDE: { rotulo: "Verde", amostra: "#3F8F6B" },
  DOURADO: { rotulo: "Dourado", amostra: "#C9A27A" },
};

export function ehTema(v: unknown): v is TemaCor {
  return typeof v === "string" && (TEMAS as readonly string[]).includes(v);
}

/** Valor do atributo `data-tema` do painel (o CSS gerado aplica o accent do preset, claro e escuro). */
export function atributoTema(tema: string | null | undefined): TemaCor {
  return ehTema(tema) ? tema : "ROSE";
}
