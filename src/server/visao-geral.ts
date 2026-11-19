// Carrega os dados escopados do casamento e calcula a Visão Geral.
import type { DbClient } from "./db.ts";
import type { CasamentoAtual } from "./tenant.ts";
import { obterCasamento } from "./dados/casamento.ts";
import { listarContratosComParcelas } from "./dados/contratos.ts";
import { calcularVisaoGeral } from "../lib/visao-geral.ts";
import { hojeSP, type DataCivil } from "../lib/datas.ts";

export async function carregarVisaoGeral(db: DbClient, ctx: CasamentoAtual, hoje: DataCivil = hojeSP()) {
  const [casamento, contratos] = await Promise.all([obterCasamento(db, ctx), listarContratosComParcelas(db, ctx)]);
  const visao = calcularVisaoGeral(
    contratos.map((c) => ({
      id: c.id,
      fornecedor: c.fornecedor,
      categoria: c.categoria,
      valorTotal: c.valorTotal.toString(),
      entrada: c.entrada.toString(),
      parcelas: c.parcelas.map((p) => ({ id: p.id, numero: p.numero, valor: p.valor.toString(), vencimento: p.vencimento, pago: p.pago })),
    })),
    casamento?.orcamentoPlanejado?.toString() ?? null,
    hoje,
  );
  return { casamento, visao, hoje };
}
