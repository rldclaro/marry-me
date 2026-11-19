// Rotas acessíveis sem login. Usado pelo proxy (redirecionamento "otimista").
export const ROTAS_PUBLICAS = ["/login", "/cadastro"] as const;

export function ehRotaPublica(pathname: string): boolean {
  return ROTAS_PUBLICAS.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}
