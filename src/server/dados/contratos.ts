// Leituras escopadas de Contratos e Parcelas. Todo `where` inclui o casamentoId do CasamentoAtual.
import type { DbClient } from "../db.ts";
import type { CasamentoAtual } from "../tenant.ts";

export function listarContratos(db: DbClient, ctx: CasamentoAtual) {
  return db.contrato.findMany({
    where: { casamentoId: ctx.casamentoId },
    orderBy: { createdAt: "asc" },
  });
}

/** Contratos + parcelas (para a lista com barra pago/falta e próxima parcela). */
export function listarContratosComParcelas(db: DbClient, ctx: CasamentoAtual) {
  return db.contrato.findMany({
    where: { casamentoId: ctx.casamentoId },
    include: { parcelas: { orderBy: { numero: "asc" } } },
    orderBy: { createdAt: "asc" },
  });
}

/** Retorna null se o contrato não existir OU for de outro casamento (sem distinguir). */
export function obterContrato(db: DbClient, ctx: CasamentoAtual, contratoId: string) {
  return db.contrato.findFirst({ where: { id: contratoId, casamentoId: ctx.casamentoId } });
}

export function obterContratoComParcelas(db: DbClient, ctx: CasamentoAtual, contratoId: string) {
  return db.contrato.findFirst({
    where: { id: contratoId, casamentoId: ctx.casamentoId },
    include: { parcelas: { orderBy: { numero: "asc" } } },
  });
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

/** Parcelas com dados do contrato (fornecedor, categoria, total de parcelas) — tela Vencimentos. */
export function listarParcelasComContrato(db: DbClient, ctx: CasamentoAtual) {
  return db.parcela.findMany({
    where: { contrato: { casamentoId: ctx.casamentoId } },
    include: {
      contrato: { select: { id: true, fornecedor: true, categoria: true, _count: { select: { parcelas: true } } } },
    },
    orderBy: [{ vencimento: "asc" }, { numero: "asc" }],
  });
}

/** Retorna null se a parcela não existir OU pertencer a contrato de outro casamento. */
export function obterParcela(db: DbClient, ctx: CasamentoAtual, parcelaId: string) {
  return db.parcela.findFirst({ where: { id: parcelaId, contrato: { casamentoId: ctx.casamentoId } } });
}
