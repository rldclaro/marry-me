// Catálogo padrão de necessidades: o que quase todo casamento precisa (20 itens).
// Semeado quando o casamento é criado (onboarding) e por `npm run necessidades:popular` nos já existentes.
import type { CategoriaContrato } from "../contratos/categorias.ts";

export const TEMPLATE_NECESSIDADES: ReadonlyArray<{ nome: string; categoria: CategoriaContrato }> = [
  { nome: "Mesas e cadeiras", categoria: "ESPACO" },
  { nome: "Cozinha equipada", categoria: "ESPACO" },
  { nome: "Estacionamento", categoria: "ESPACO" },
  { nome: "Buffet", categoria: "ALIMENTACAO" },
  { nome: "Bebidas", categoria: "ALIMENTACAO" },
  { nome: "Bolo e doces", categoria: "ALIMENTACAO" },
  { nome: "Garçons e equipe de apoio", categoria: "ALIMENTACAO" },
  { nome: "Decoração e flores", categoria: "DECORACAO" },
  { nome: "Iluminação", categoria: "DECORACAO" },
  { nome: "Som", categoria: "MUSICA" },
  { nome: "DJ ou banda", categoria: "MUSICA" },
  { nome: "Fotografia", categoria: "FOTOGRAFIA" },
  { nome: "Filmagem", categoria: "FOTOGRAFIA" },
  { nome: "Cerimonialista", categoria: "CERIMONIAL" },
  { nome: "Vestido da noiva", categoria: "VESTUARIO" },
  { nome: "Traje do noivo", categoria: "VESTUARIO" },
  { nome: "Alianças", categoria: "ALIANCAS" },
  { nome: "Convites", categoria: "CONVITES" },
  { nome: "Celebrante", categoria: "CELEBRANTE" },
  { nome: "Lembrancinhas", categoria: "OUTROS" },
];

/** Cópia nova a cada chamada (mexer numa não altera o template). */
export function necessidadesDoTemplate(): Array<{ nome: string; categoria: CategoriaContrato }> {
  return TEMPLATE_NECESSIDADES.map((n) => ({ ...n }));
}
