// Categorias de contrato: espelham o enum Categoria do Prisma (teste garante).
// Definidas aqui para poderem ser usadas no navegador sem importar o Prisma.
export const CATEGORIAS = [
  "ESPACO", "ALIMENTACAO", "DECORACAO", "FOTOGRAFIA", "CERIMONIAL", "VESTUARIO",
  "MUSICA", "ALIANCAS", "CONVITES", "CELEBRANTE", "OUTROS",
] as const;

export type CategoriaContrato = (typeof CATEGORIAS)[number];

/** Rótulo e cor do "pontinho" (cores do mockup contratos.html para Espaço/Alimentação/Fotografia). */
export const INFO_CATEGORIA: Record<CategoriaContrato, { rotulo: string; cor: string }> = {
  ESPACO: { rotulo: "Espaço", cor: "#B0576A" },
  ALIMENTACAO: { rotulo: "Alimentação", cor: "#B4791E" },
  DECORACAO: { rotulo: "Decoração", cor: "#C77C78" },
  FOTOGRAFIA: { rotulo: "Fotografia", cor: "#7F77DD" },
  CERIMONIAL: { rotulo: "Cerimonial", cor: "#5E8CA8" },
  VESTUARIO: { rotulo: "Vestuário", cor: "#A86B9C" },
  MUSICA: { rotulo: "Música", cor: "#4F9A94" },
  ALIANCAS: { rotulo: "Alianças", cor: "#C49A6C" },
  CONVITES: { rotulo: "Convites", cor: "#8C7B6B" },
  CELEBRANTE: { rotulo: "Celebrante", cor: "#6B8E5A" },
  OUTROS: { rotulo: "Outros", cor: "#8B827A" },
};

export function ehCategoria(v: unknown): v is CategoriaContrato {
  return typeof v === "string" && (CATEGORIAS as readonly string[]).includes(v);
}
