// Schemas Zod de autenticação — compartilhados entre servidor e scripts.
import { z } from "zod";

export const emailSchema = z
  .string({ error: "Informe o e-mail." })
  .trim()
  .toLowerCase()
  .pipe(z.email("E-mail inválido."));

export const SENHA_MIN = 8;
export const SENHA_MAX = 128;

export const novaSenhaSchema = z
  .string({ error: "Informe a senha." })
  .min(SENHA_MIN, `A senha precisa ter pelo menos ${SENHA_MIN} caracteres.`)
  .max(SENHA_MAX, `A senha pode ter no máximo ${SENHA_MAX} caracteres.`);

export const loginSchema = z.object({
  email: emailSchema,
  // No login não exigimos tamanho mínimo: só conferimos com o hash.
  senha: z.string({ error: "Informe a senha." }).min(1, "Informe a senha.").max(SENHA_MAX),
});
export type LoginEntrada = z.infer<typeof loginSchema>;

export const cadastroSchema = z
  .object({
    nome: z.string({ error: "Informe seu nome." }).trim().min(1, "Informe seu nome.").max(80, "Nome muito longo."),
    email: emailSchema,
    senha: novaSenhaSchema,
    confirmarSenha: z.string({ error: "Confirme a senha." }),
  })
  .refine((d) => d.senha === d.confirmarSenha, {
    path: ["confirmarSenha"],
    message: "As senhas não conferem.",
  });
export type CadastroEntrada = z.infer<typeof cadastroSchema>;

/** Converte erros do Zod em { campo: primeiraMensagem }. */
export function errosPorCampo(erro: z.ZodError): Record<string, string> {
  const saida: Record<string, string> = {};
  for (const issue of erro.issues) {
    const campo = String(issue.path[0] ?? "_");
    if (!(campo in saida)) saida[campo] = issue.message;
  }
  return saida;
}
