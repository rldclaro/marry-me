// Troca e-mail e/ou senha de UM usuário existente (ex.: usuários do seed com e-mail placeholder).
// Não cria nem apaga nada.
import { z } from "zod";
import { emailSchema, errosPorCampo, novaSenhaSchema } from "../../lib/validacao/auth.ts";
import { hashSenha } from "../../lib/senha.ts";
import type { DbClient } from "../db.ts";

export const definirAcessoSchema = z
  .object({
    emailAtual: emailSchema,
    emailNovo: emailSchema.optional(),
    senha: novaSenhaSchema.optional(),
  })
  .refine((d) => d.emailNovo || d.senha, { message: "Informe um e-mail novo e/ou uma senha." });

export type ResultadoDefinirAcesso =
  | { ok: true; email: string; trocouEmail: boolean; trocouSenha: boolean }
  | { ok: false; erro: string };

export async function definirAcesso(
  db: Pick<DbClient, "user">,
  entrada: unknown,
  hash: typeof hashSenha = hashSenha,
): Promise<ResultadoDefinirAcesso> {
  const parsed = definirAcessoSchema.safeParse(entrada);
  if (!parsed.success) return { ok: false, erro: Object.values(errosPorCampo(parsed.error)).join(" ") };
  const { emailAtual, emailNovo, senha } = parsed.data;

  const user = await db.user.findUnique({ where: { email: emailAtual }, select: { id: true } });
  if (!user) return { ok: false, erro: `Nenhum usuário com o e-mail ${emailAtual}.` };

  const trocaEmail = emailNovo !== undefined && emailNovo !== emailAtual;
  if (trocaEmail) {
    const ocupado = await db.user.findUnique({ where: { email: emailNovo }, select: { id: true } });
    if (ocupado) return { ok: false, erro: `O e-mail ${emailNovo} já pertence a outro usuário.` };
  }

  const atualizado = await db.user.update({
    where: { id: user.id },
    data: {
      ...(trocaEmail ? { email: emailNovo } : {}),
      ...(senha ? { senhaHash: await hash(senha) } : {}),
    },
    select: { email: true },
  });

  return { ok: true, email: atualizado.email, trocouEmail: trocaEmail, trocouSenha: Boolean(senha) };
}
