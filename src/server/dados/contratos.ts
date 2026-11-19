// Leituras escopadas de Contratos e Parcelas. Escritas (CRUD) chegam na Etapa 4,
// seguindo a mesma regra: todo `where` inclui o casamentoId do CasamentoAtual.
import type { DbClient } from "../db.ts";
import type { CasamentoAtual } from "../tenant.ts";

export function listarContratos(db: DbClient, ctx: CasamentoAtual) {
  return db.contrato.findMany({
    where: { casamentoId: ctx.casamentoId },
    orderBy: { createdAt: "asc" },
  });
}

/** Retorna null se o contrato não existir OU for de outro casamento (sem distinguir). */
export function obterContrato(db: DbClient, ctx: CasamentoAtual, contratoId: string) {
  return db.contrato.findFirst({ where: { id: contratoId, casamentoId: ctx.casamentoId } });
}

export function listarParcelas(db: DbClient, ctx: CasamentoAtual, filtro: { contratoId?: string } = {}) {
  return db.parcela.findMany({
    where: {
      contrato: { casamentoId: ctx.casamentoId },
      ...(filtro.contratoId ? { contratoId: filtro.contratoId } : {}),
    },
    orderBy: [{ vencimento: "asc" }, { numero: "asc" }],
  });
}

/** Retorna null se a parcela não existir OU pertencer a contrato de outro casamento. */
export function obterParcela(db: DbClient, ctx: CasamentoAtual, parcelaId: string) {
  return db.parcela.findFirst({ where: { id: parcelaId, contrato: { casamentoId: ctx.casamentoId } } });
}
