// Ponto ÚNICO que resolve "de qual casamento é este usuário logado".
// Toda leitura/escrita de dados do casamento recebe o `CasamentoAtual` retornado aqui
// e filtra por `casamentoId`. Ver src/server/dados/.
import type { Papel } from "@prisma/client";
import { prisma, type DbClient } from "./db.ts";

declare const marcaCasamentoAtual: unique symbol;

/**
 * Contexto do tenant. A "marca" (brand) impede montar esse objeto à mão por engano:
 * a única forma normal de obter um é via `getCasamentoAtual`.
 */
export type CasamentoAtual = {
  readonly userId: string;
  readonly casamentoId: string;
  readonly papel: Papel;
  readonly [marcaCasamentoAtual]: true;
};

/** Formato mínimo de sessão de que precisamos (compatível com a Session do NextAuth). */
export type SessaoLike = { user?: { id?: string | null } | null } | null | undefined;

export async function getCasamentoAtual(
  session: SessaoLike,
  db: Pick<DbClient, "membership"> = prisma,
): Promise<CasamentoAtual | null> {
  const userId = session?.user?.id;
  if (!userId) return null;

  // Fase 1: cada usuário pertence a um casamento. Se um dia houver mais de um,
  // a escolha é determinística (o mais antigo).
  const m = await db.membership.findFirst({
    where: { userId },
    orderBy: { casamento: { createdAt: "asc" } },
    select: { casamentoId: true, papel: true },
  });
  if (!m) return null;

  return { userId, casamentoId: m.casamentoId, papel: m.papel } as CasamentoAtual;
}

export class AcessoNegadoError extends Error {
  constructor(public readonly motivo: "NAO_AUTENTICADO" | "SEM_CASAMENTO") {
    super(motivo === "NAO_AUTENTICADO" ? "Usuário não autenticado." : "Usuário sem casamento.");
    this.name = "AcessoNegadoError";
  }
}

/** Versão que lança erro — para server actions e rotas que exigem casamento. */
export async function exigirCasamentoAtual(
  session: SessaoLike,
  db: Pick<DbClient, "membership"> = prisma,
): Promise<CasamentoAtual> {
  if (!session?.user?.id) throw new AcessoNegadoError("NAO_AUTENTICADO");
  const ctx = await getCasamentoAtual(session, db);
  if (!ctx) throw new AcessoNegadoError("SEM_CASAMENTO");
  return ctx;
}
