// Garante que TODA consulta da camada de dados filtra pelo casamentoId do contexto.
import { describe, expect, it } from "vitest";
import type { CasamentoAtual } from "@/server/tenant";
import * as dadosCasamento from "@/server/dados/casamento";
import * as dadosContratos from "@/server/dados/contratos";
import { dbGravador } from "./_fakes";

const ctx = { userId: "u1", casamentoId: "CASAMENTO_A", papel: "OWNER" } as CasamentoAtual;

/** Procura casamentoId (ou id do casamento) em qualquer nível do `where`. */
function filtraPorCasamento(where: unknown, model: string): boolean {
  if (!where || typeof where !== "object") return false;
  const w = where as Record<string, unknown>;
  if (w.casamentoId === ctx.casamentoId) return true;
  if (model === "casamento" && w.id === ctx.casamentoId) return true;
  return Object.values(w).some((v) => filtraPorCasamento(v, model));
}

const casos: Array<[string, (db: any) => Promise<unknown>]> = [
  ["obterCasamento", (db) => dadosCasamento.obterCasamento(db, ctx)],
  ["listarMembros", (db) => dadosCasamento.listarMembros(db, ctx)],
  ["listarContratos", (db) => dadosContratos.listarContratos(db, ctx)],
  ["obterContrato", (db) => dadosContratos.obterContrato(db, ctx, "CONTRATO_X")],
  ["listarParcelas", (db) => dadosContratos.listarParcelas(db, ctx)],
  ["listarParcelas (por contrato)", (db) => dadosContratos.listarParcelas(db, ctx, { contratoId: "CONTRATO_X" })],
  ["obterParcela", (db) => dadosContratos.obterParcela(db, ctx, "PARCELA_X")],
];

describe("camada de dados — escopo por casamentoId", () => {
  it.each(casos)("%s filtra pelo casamentoId do contexto", async (_nome, fn) => {
    const { db, chamadas } = dbGravador();
    await fn(db);
    expect(chamadas.length).toBeGreaterThan(0);
    for (const c of chamadas) expect(filtraPorCasamento(c.args?.where, c.model), `${c.model}.${c.metodo}`).toBe(true);
  });

  it("obter* por id usam findFirst com id E casamento (nunca findUnique só por id)", async () => {
    const { db, chamadas } = dbGravador();
    await dadosContratos.obterContrato(db, ctx, "CONTRATO_X");
    await dadosContratos.obterParcela(db, ctx, "PARCELA_X");
    expect(chamadas.map((c) => c.metodo)).toEqual(["findFirst", "findFirst"]);
    expect(chamadas[0].args.where).toEqual({ id: "CONTRATO_X", casamentoId: "CASAMENTO_A" });
    expect(chamadas[1].args.where).toEqual({ id: "PARCELA_X", contrato: { casamentoId: "CASAMENTO_A" } });
  });

  it("todas as funções exportadas da camada de dados estão cobertas por este teste", () => {
    const exportadas = [...Object.keys(dadosCasamento), ...Object.keys(dadosContratos)].sort();
    const cobertas = [...new Set(casos.map(([n]) => n.split(" ")[0]))].sort();
    expect(cobertas).toEqual(exportadas);
  });
});
