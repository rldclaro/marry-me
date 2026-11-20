// Semeia o catálogo padrão de necessidades num casamento.
// - Onboarding: na MESMA transação que cria o casamento.
// - Casamentos já existentes: `npm run necessidades:popular` (prisma/popular-necessidades.ts).
// Não destrutivo e idempotente: casamento com QUALQUER necessidade fica como está.
import type { PrismaClient } from "@prisma/client";
import type { DbClient } from "../db.ts";
import { necessidadesDoTemplate } from "../../lib/necessidades/template.ts";

/** Cria o catálogo se o casamento ainda não tem nenhuma necessidade. Retorna quantas criou. */
export async function semearNecessidades(db: DbClient, casamentoId: string): Promise<number> {
  const existentes = await db.necessidade.count({ where: { casamentoId } });
  if (typeof existentes === "number" && existentes > 0) return 0;
  const linhas = necessidadesDoTemplate().map((n) => ({ ...n, casamentoId }));
  const r = await db.necessidade.createMany({ data: linhas });
  return r?.count ?? linhas.length;
}

/** Popula os casamentos sem nenhuma necessidade (cada um na sua transação). `seco` só conta. */
export async function popularCasamentosSemNecessidades(
  db: Pick<PrismaClient, "casamento" | "$transaction">,
  { seco = false }: { seco?: boolean } = {},
): Promise<{ casamentos: number; necessidadesCriadas: number }> {
  const alvos = await db.casamento.findMany({ where: { necessidades: { none: {} } }, select: { id: true } });
  let necessidadesCriadas = 0;
  for (const c of alvos) {
    if (seco) necessidadesCriadas += necessidadesDoTemplate().length;
    else necessidadesCriadas += await db.$transaction((tx) => semearNecessidades(tx, c.id));
  }
  return { casamentos: alvos.length, necessidadesCriadas };
}
