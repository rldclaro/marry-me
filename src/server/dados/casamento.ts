// Casamento atual e seus membros. Leituras e escritas SEMPRE via CasamentoAtual.
import type { DbClient } from "../db.ts";
import type { CasamentoAtual } from "../tenant.ts";
import type { DadosCasamento } from "../../lib/casamento-form.ts";
import type { TemaCor } from "../../lib/temas.ts";
import { civilParaDate } from "../../lib/datas.ts";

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

/** Edita nomes, data e orçamento (qualquer membro do casal pode). */
export function atualizarCasamento(db: DbClient, ctx: CasamentoAtual, dados: DadosCasamento) {
  return db.casamento.update({
    where: { id: ctx.casamentoId },
    data: {
      nomeNoivo1: dados.nomeNoivo1,
      nomeNoivo2: dados.nomeNoivo2,
      dataCasamento: dados.dataCasamento ? civilParaDate(dados.dataCasamento) : null,
      orcamentoPlanejado: dados.orcamentoPlanejado ? dados.orcamentoPlanejado.toFixed(2) : null,
    },
    select: { id: true },
  });
}

export function definirTema(db: DbClient, ctx: CasamentoAtual, tema: TemaCor) {
  return db.casamento.update({ where: { id: ctx.casamentoId }, data: { tema }, select: { tema: true } });
}
