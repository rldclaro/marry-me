// Itens de navegação do shell (spec seção 8 + docs/mockups/menu-*.html).
export type IconeNav =
  | "inicio" | "contratos" | "vencimentos" | "convidados" | "checklist" | "categorias" | "configuracoes" | "necessidades" | "mais";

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
  { rotulo: "Convidados", href: "/convidados", icone: "convidados" },
  { rotulo: "Checklist", href: "/checklist", icone: "checklist" },
  { rotulo: "Necessidades", href: "/necessidades", icone: "necessidades" },
  { rotulo: "Categorias", href: "/categorias", icone: "categorias" },
  { rotulo: "Configurações", href: "/configuracoes", icone: "configuracoes" },
];

/** Itens "Em breve" da sidebar — só visuais, sem rota. */
export const ITENS_EM_BREVE: readonly { rotulo: string; icone: IconeNav; selo: string }[] = [];

/** Abas do rodapé (mobile) — docs/mockups/convidados.html: 4 abas + "Mais". */
export const ITENS_MOBILE: readonly ItemNav[] = [
  { rotulo: "Início", href: "/", icone: "inicio" },
  { rotulo: "Contratos", href: "/contratos", icone: "contratos" },
  { rotulo: "Vencimentos", href: "/vencimentos", icone: "vencimentos" },
  { rotulo: "Convidados", href: "/convidados", icone: "convidados" },
];

/** O que abre no "Mais" (mobile). */
export const ITENS_MAIS: readonly ItemNav[] = [
  { rotulo: "Checklist", href: "/checklist", icone: "checklist" },
  { rotulo: "Necessidades", href: "/necessidades", icone: "necessidades" },
  { rotulo: "Categorias", href: "/categorias", icone: "categorias" },
  { rotulo: "Configurações", href: "/configuracoes", icone: "configuracoes" },
];

/** "Mais" fica destacado quando a tela atual é uma das que ele abre. */
export function maisAtivo(pathname: string): boolean {
  return ITENS_MAIS.some((i) => rotaAtiva(pathname, i.href));
}

/** O item está ativo? "/" só casa exatamente; os demais casam com sub-rotas (/contratos/123). */
export function rotaAtiva(pathname: string, href: string): boolean {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (href === "/") return p === "/";
  return p === href || p.startsWith(`${href}/`);
}
