// Token de convite: 32 bytes aleatórios (base64url). No banco vai SÓ o hash SHA-256.
// Quem lê o banco não consegue montar um link válido.
import { createHash, randomBytes } from "node:crypto";

export const VALIDADE_CONVITE_DIAS = 7;
/** Fase 1: o casamento tem no máximo 2 membros (o casal). */
export const MAX_MEMBROS = 2;

export function gerarToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Formato de token plausível (evita consulta ao banco com lixo). */
export function tokenPlausivel(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}

/** "barbara@gmail.com" → "b•••••a@gmail.com" (para mostrar a quem só tem o link). */
export function mascararEmail(email: string): string {
  const [local, dominio] = email.split("@");
  if (!dominio) return "•••";
  if (local.length <= 2) return `${local[0] ?? ""}•••@${dominio}`;
  return `${local[0]}${"•".repeat(Math.min(local.length - 2, 5))}${local.at(-1)}@${dominio}`;
}
