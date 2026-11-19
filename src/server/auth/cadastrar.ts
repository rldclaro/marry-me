// Regra de cadastro de usuário. Não cria Casamento (isso é o onboarding, Etapa 6).
import { cadastroSchema, errosPorCampo } from "../../lib/validacao/auth.ts";
import { hashSenha } from "../../lib/senha.ts";
import type { DbClient } from "../db.ts";

export type ResultadoCadastro =
  | { ok: true; usuario: { id: string; nome: string; email: string } }
  | { ok: false; erros: Record<string, string> };

const EMAIL_EM_USO = { email: "Este e-mail já está cadastrado." };

export async function cadastrarUsuario(
  db: Pick<DbClient, "user">,
  entrada: unknown,
  hash: typeof hashSenha = hashSenha,
): Promise<ResultadoCadastro> {
  const parsed = cadastroSchema.safeParse(entrada);
  if (!parsed.success) return { ok: false, erros: errosPorCampo(parsed.error) };
  const { nome, email, senha } = parsed.data;

  const existente = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existente) return { ok: false, erros: EMAIL_EM_USO };

  try {
    const usuario = await db.user.create({
      data: { nome, email, senhaHash: await hash(senha) },
      select: { id: true, nome: true, email: true },
    });
    return { ok: true, usuario };
  } catch (e) {
    // Corrida: outro cadastro com o mesmo e-mail entrou entre o findUnique e o create.
    if ((e as { code?: string })?.code === "P2002") return { ok: false, erros: EMAIL_EM_USO };
    throw e;
  }
}
