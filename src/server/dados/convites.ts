// Gestão de convites pelo casamento atual (escopada por casamentoId). Só o OWNER convida/cancela.
import type { DbClient } from "../db.ts";
import type { CasamentoAtual } from "../tenant.ts";
import { MAX_MEMBROS, VALIDADE_CONVITE_DIAS, gerarToken } from "../convites/token.ts";

/** Convite pendente (não aceito, não cancelado, não expirado) do casamento atual. */
export function obterConvitePendente(db: DbClient, ctx: CasamentoAtual, agora: Date = new Date()) {
  return db.convite.findFirst({
    where: { casamentoId: ctx.casamentoId, aceitoEm: null, canceladoEm: null, expiraEm: { gt: agora } },
    select: { id: true, email: true, expiraEm: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
}

export type ResultadoCriarConvite =
  | { ok: true; token: string; conviteId: string; email: string; expiraEm: Date }
  | { ok: false; motivo: "SOMENTE_OWNER" | "CASAL_COMPLETO" | "JA_E_MEMBRO" };

/**
 * Cria um convite para `email` (já normalizado). Cancela convites pendentes anteriores do mesmo
 * casamento (só um link válido por vez). Devolve o token em texto UMA única vez — no banco fica o hash.
 * Chame dentro de uma transação.
 */
export async function criarConvite(
  db: DbClient,
  ctx: CasamentoAtual,
  email: string,
  agora: Date = new Date(),
): Promise<ResultadoCriarConvite> {
  if (ctx.papel !== "OWNER") return { ok: false, motivo: "SOMENTE_OWNER" };

  const membros = await db.membership.findMany({
    where: { casamentoId: ctx.casamentoId },
    select: { user: { select: { email: true } } },
  });
  if (membros.some((m) => m.user.email === email)) return { ok: false, motivo: "JA_E_MEMBRO" };
  if (membros.length >= MAX_MEMBROS) return { ok: false, motivo: "CASAL_COMPLETO" };

  await db.convite.updateMany({
    where: { casamentoId: ctx.casamentoId, aceitoEm: null, canceladoEm: null },
    data: { canceladoEm: agora },
  });

  const { token, hash } = gerarToken();
  const expiraEm = new Date(agora.getTime() + VALIDADE_CONVITE_DIAS * 86_400_000);
  const convite = await db.convite.create({
    data: { casamentoId: ctx.casamentoId, email, tokenHash: hash, criadoPorId: ctx.userId, expiraEm },
    select: { id: true },
  });
  return { ok: true, token, conviteId: convite.id, email, expiraEm };
}

/** Cancela um convite pendente do casamento atual. Só OWNER. true = cancelado. */
export async function cancelarConvite(db: DbClient, ctx: CasamentoAtual, conviteId: string, agora: Date = new Date()): Promise<boolean> {
  if (ctx.papel !== "OWNER") return false;
  const r = await db.convite.updateMany({
    where: { id: conviteId, casamentoId: ctx.casamentoId, aceitoEm: null, canceladoEm: null },
    data: { canceladoEm: agora },
  });
  return r.count === 1;
}
