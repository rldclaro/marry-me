// Carrega os convidados + o custo total do casamento (soma dos contratos) e calcula o resumo da tela.
import Decimal from "decimal.js";
import type { DbClient } from "./db.ts";
import type { CasamentoAtual } from "./tenant.ts";
import { listarConvidados } from "./dados/convidados.ts";
import { listarContratos } from "./dados/contratos.ts";
import { resumirConvidados } from "../lib/convidados/custos.ts";

export async function carregarConvidados(db: DbClient, ctx: CasamentoAtual) {
  const [convidados, contratos] = await Promise.all([listarConvidados(db, ctx), listarContratos(db, ctx)]);
  // Mesmo "custo real" da Visão Geral: soma do valor total dos contratos.
  // Valores atravessam a fronteira Prisma → decimal.js como texto (as duas classes Decimal são distintas).
  const custoTotal = contratos.reduce((acc, c) => acc.plus(c.valorTotal.toString()), new Decimal(0));
  return { convidados, resumo: resumirConvidados(convidados, custoTotal) };
}
