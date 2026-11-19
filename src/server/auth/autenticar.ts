// Regra de login (usada pelo provider Credentials do NextAuth). Testável sem NextAuth e sem banco.
import { loginSchema } from "../../lib/validacao/auth.ts";
import { hashSenha, verificarSenha } from "../../lib/senha.ts";
import type { DbClient } from "../db.ts";

export interface UsuarioAutenticado {
  id: string;
  nome: string;
  email: string;
}

// Hash "isca": quando o e-mail não existe, ainda gastamos o mesmo tempo verificando
// uma senha. Assim o tempo de resposta não revela quais e-mails estão cadastrados.
let hashIsca: Promise<string> | undefined;
function obterHashIsca() {
  hashIsca ??= hashSenha(crypto.randomUUID());
  return hashIsca;
}

export async function autenticar(
  db: Pick<DbClient, "user">,
  entrada: unknown,
  verificar: typeof verificarSenha = verificarSenha,
): Promise<UsuarioAutenticado | null> {
  const parsed = loginSchema.safeParse(entrada);
  if (!parsed.success) return null;
  const { email, senha } = parsed.data;

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, nome: true, email: true, senhaHash: true },
  });

  if (!user) {
    await verificar(senha, await obterHashIsca());
    return null;
  }

  const ok = await verificar(senha, user.senhaHash);
  return ok ? { id: user.id, nome: user.nome, email: user.email } : null;
}
