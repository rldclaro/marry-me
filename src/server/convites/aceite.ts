// Leitura e ACEITE de convite pelo token (fluxo do convidado — ainda sem CasamentoAtual).
//
// Garantias de isolamento:
// - O casamento de destino vem EXCLUSIVAMENTE da linha do convite no banco (achada pelo hash do token).
//   Nada no pedido escolhe o casamento.
// - Só aceita quem está logado com o MESMO e-mail do convite.
// - Quem já participa de outro casamento não pode aceitar (Fase 1: 1 casamento por usuário).
// - Convite expirado, cancelado ou já usado não vale. Uso único garantido por update condicional.
import type { DbClient } from "../db.ts";
import { MAX_MEMBROS, hashToken, tokenPlausivel } from "./token.ts";

export type SituacaoConvite = "VALIDO" | "INEXISTENTE" | "EXPIRADO" | "USADO" | "CANCELADO";

export async function lerConvite(db: DbClient, token: unknown, agora: Date = new Date()) {
  if (!tokenPlausivel(token)) return { situacao: "INEXISTENTE" as const, convite: null };
  const convite = await db.convite.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      casamentoId: true,
      email: true,
      expiraEm: true,
      aceitoEm: true,
      canceladoEm: true,
      casamento: { select: { nomeNoivo1: true, nomeNoivo2: true } },
      criadoPor: { select: { nome: true } },
    },
  });
  if (!convite) return { situacao: "INEXISTENTE" as const, convite: null };
  const situacao: SituacaoConvite = convite.aceitoEm
    ? "USADO"
    : convite.canceladoEm
      ? "CANCELADO"
      : convite.expiraEm <= agora
        ? "EXPIRADO"
        : "VALIDO";
  return { situacao, convite };
}

export type ResultadoAceite =
  | { ok: true; casamentoId: string; jaEraMembro: boolean }
  | { ok: false; motivo: Exclude<SituacaoConvite, "VALIDO"> | "EMAIL_DIFERENTE" | "OUTRO_CASAMENTO" | "CASAL_COMPLETO" | "USUARIO_INEXISTENTE" };

/** Aceita o convite em nome de `userId`. Chame dentro de uma transação. */
export async function aceitarConvite(
  db: DbClient,
  token: unknown,
  userId: string,
  agora: Date = new Date(),
): Promise<ResultadoAceite> {
  const { situacao, convite } = await lerConvite(db, token, agora);
  if (situacao !== "VALIDO" || !convite) return { ok: false, motivo: situacao as Exclude<SituacaoConvite, "VALIDO"> };

  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) return { ok: false, motivo: "USUARIO_INEXISTENTE" };
  if (user.email !== convite.email) return { ok: false, motivo: "EMAIL_DIFERENTE" };

  const memberships = await db.membership.findMany({ where: { userId }, select: { casamentoId: true } });
  if (memberships.some((m) => m.casamentoId === convite.casamentoId)) {
    return { ok: true, casamentoId: convite.casamentoId, jaEraMembro: true };
  }
  if (memberships.length > 0) return { ok: false, motivo: "OUTRO_CASAMENTO" };

  const membros = await db.membership.count({ where: { casamentoId: convite.casamentoId } });
  if (membros >= MAX_MEMBROS) return { ok: false, motivo: "CASAL_COMPLETO" };

  // Uso único: só marca se ainda estiver pendente (protege contra dois cliques/abas ao mesmo tempo).
  const marcado = await db.convite.updateMany({
    where: { id: convite.id, aceitoEm: null, canceladoEm: null, expiraEm: { gt: agora } },
    data: { aceitoEm: agora, aceitoPorId: userId },
  });
  if (marcado.count !== 1) return { ok: false, motivo: "USADO" };

  await db.membership.create({ data: { userId, casamentoId: convite.casamentoId, papel: "PARCEIRO" } });
  return { ok: true, casamentoId: convite.casamentoId, jaEraMembro: false };
}

/** Convites válidos endereçados a este e-mail (para avisar no primeiro acesso). */
export function convitesPendentesPara(db: DbClient, email: string, agora: Date = new Date()) {
  return db.convite.findMany({
    where: { email, aceitoEm: null, canceladoEm: null, expiraEm: { gt: agora } },
    select: { id: true, casamento: { select: { nomeNoivo1: true, nomeNoivo2: true } }, criadoPor: { select: { nome: true } } },
  });
}
