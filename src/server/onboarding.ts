// Primeiro acesso: cria o Casamento (com checklist e necessidades padrão) e torna o usuário OWNER.
// Só para quem ainda não tem casamento.
import type { DbClient } from "./db.ts";
import { semearChecklist } from "./checklist/semear.ts";
import { semearNecessidades } from "./necessidades/semear.ts";
import type { DadosCasamento } from "../lib/casamento-form.ts";
import { civilParaDate } from "../lib/datas.ts";

export type ResultadoOnboarding = { ok: true; casamentoId: string } | { ok: false; motivo: "JA_TEM_CASAMENTO" };

/** Chame dentro de uma transação (confere e cria). */
export async function criarCasamentoInicial(db: DbClient, userId: string, dados: DadosCasamento): Promise<ResultadoOnboarding> {
  const existente = await db.membership.findFirst({ where: { userId }, select: { casamentoId: true } });
  if (existente) return { ok: false, motivo: "JA_TEM_CASAMENTO" };

  const casamento = await db.casamento.create({
    data: {
      nomeNoivo1: dados.nomeNoivo1,
      nomeNoivo2: dados.nomeNoivo2,
      dataCasamento: dados.dataCasamento ? civilParaDate(dados.dataCasamento) : null,
      orcamentoPlanejado: dados.orcamentoPlanejado ? dados.orcamentoPlanejado.toFixed(2) : null,
      memberships: { create: { userId, papel: "OWNER" } },
    },
    select: { id: true },
  });
  // Checklist (Etapa 9) e catálogo de necessidades (Etapa 11) já nascem com o padrão, na mesma transação.
  await semearChecklist(db, casamento.id);
  await semearNecessidades(db, casamento.id);
  return { ok: true, casamentoId: casamento.id };
}
