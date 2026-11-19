// Rotas acessíveis sem login. Usado pelo proxy (redirecionamento "otimista").
// /convite/<token>: quem recebe o link ainda pode não ter conta (a página trata cada caso).
export const ROTAS_PUBLICAS = ["/login", "/cadastro", "/convite"] as const;

export function ehRotaPublica(pathname: string): boolean {
  return ROTAS_PUBLICAS.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}
