// Itens de navegação do shell (spec seção 8 + docs/mockups/menu-*.html).
export type IconeNav = "inicio" | "contratos" | "vencimentos" | "checklist" | "categorias" | "configuracoes" | "necessidades";

export interface ItemNav {
  rotulo: string;
  href: string;
  icone: IconeNav;
}

/** Sidebar (desktop) — ordem do mockup menu-desktop.html. */
export const ITENS_DESKTOP: readonly ItemNav[] = [
  { rotulo: "Visão Geral", href: "/", icone: "inicio" },
  { rotulo: "Contratos", href: "/contratos", icone: "contratos" },
  { rotulo: "Vencimentos", href: "/vencimentos", icone: "vencimentos" },
  { rotulo: "Checklist", href: "/checklist", icone: "checklist" },
  { rotulo: "Categorias", href: "/categorias", icone: "categorias" },
  { rotulo: "Configurações", href: "/configuracoes", icone: "configuracoes" },
];

/** Itens "Em breve" da sidebar — só visuais, sem rota. */
export const ITENS_EM_BREVE: readonly { rotulo: string; icone: IconeNav; selo: string }[] = [
  { rotulo: "Necessidades", icone: "necessidades", selo: "Fase 2" },
];

/** Abas do rodapé (mobile) — Categorias vive dentro da Visão Geral. */
export const ITENS_MOBILE: readonly ItemNav[] = [
  { rotulo: "Início", href: "/", icone: "inicio" },
  { rotulo: "Contratos", href: "/contratos", icone: "contratos" },
  { rotulo: "Vencimentos", href: "/vencimentos", icone: "vencimentos" },
  { rotulo: "Checklist", href: "/checklist", icone: "checklist" },
  { rotulo: "Config", href: "/configuracoes", icone: "configuracoes" },
];

/** O item está ativo? "/" só casa exatamente; os demais casam com sub-rotas (/contratos/123). */
export function rotaAtiva(pathname: string, href: string): boolean {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (href === "/") return p === "/";
  return p === href || p.startsWith(`${href}/`);
}
