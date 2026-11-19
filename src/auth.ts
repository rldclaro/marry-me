// Configuração do NextAuth v5 — login por e-mail + senha, sessão em JWT (cookie).
// Exige AUTH_SECRET no ambiente (.env) em runtime.
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/auth.config";
import { prisma } from "@/server/db";
import { autenticar } from "@/server/auth/autenticar";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, senha: {} },
      authorize: async (credentials) => {
        const u = await autenticar(prisma, credentials);
        return u ? { id: u.id, name: u.nome, email: u.email } : null;
      },
    }),
  ],
});
