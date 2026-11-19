// Proxy (antigo "middleware" do Next) — redirecionamento OTIMISTA:
// sem sessão + rota privada → /login. Só lê o cookie; não acessa o banco.
// A proteção real continua no servidor: páginas exigem sessão e dados exigem CasamentoAtual.
import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";
import { ehRotaPublica } from "@/lib/rotas";

const { auth } = NextAuth(authConfig);

export const proxy = auth((req) => {
  if (!req.auth?.user && !ehRotaPublica(req.nextUrl.pathname)) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
});

export const config = {
  // Tudo, exceto rotas internas do NextAuth, assets do Next e arquivos com extensão (favicon, imagens…).
  matcher: ["/((?!api/auth|_next/static|_next/image|.*\\..*).*)"],
};
