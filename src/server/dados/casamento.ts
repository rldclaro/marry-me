// Leituras escopadas do Casamento e seus membros. Sempre via CasamentoAtual.
import type { DbClient } from "../db.ts";
import type { CasamentoAtual } from "../tenant.ts";

export function obterCasamento(db: DbClient, ctx: CasamentoAtual) {
  return db.casamento.findUnique({ where: { id: ctx.casamentoId } });
}

export function listarMembros(db: DbClient, ctx: CasamentoAtual) {
  return db.membership.findMany({
    where: { casamentoId: ctx.casamentoId },
    select: { papel: true, user: { select: { id: true, nome: true, email: true } } },
    orderBy: { papel: "asc" }, // OWNER primeiro
  });
}
