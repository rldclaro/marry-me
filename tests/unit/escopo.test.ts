// Garante que TODA consulta (leitura e escrita) da camada de dados filtra pelo casamentoId do contexto.
import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import type { CasamentoAtual } from "@/server/tenant";
import * as dadosCasamento from "@/server/dados/casamento";
import * as dadosContratos from "@/server/dados/contratos";
import * as escritaContratos from "@/server/dados/contratos-escrita";
import * as dadosConvites from "@/server/dados/convites";
import * as dadosTarefas from "@/server/dados/tarefas";
import * as dadosConvidados from "@/server/dados/convidados";
import * as dadosNecessidades from "@/server/dados/necessidades";
import type { DadosIncluso } from "@/lib/necessidades/formulario";
import type { DadosConvidado } from "@/lib/convidados/formulario";
import type { DadosContrato } from "@/lib/contratos/formulario";
import { dbGravador } from "./_fakes";

const ctx = { userId: "u1", casamentoId: "CASAMENTO_A", papel: "OWNER" } as CasamentoAtual;

/** Procura casamentoId (ou id do casamento) em qualquer nível de `where` — ou em `data` (criação). */
function filtraPorCasamento(args: any, model: string, metodo: string): boolean {
  // createMany: TODAS as linhas precisam do casamentoId do contexto.
  if (metodo === "createMany") {
    return Array.isArray(args?.data) && args.data.length > 0 && args.data.every((d: any) => d.casamentoId === ctx.casamentoId);
  }
  const alvo = metodo === "create" ? args?.data : args?.where;
  const busca = (v: unknown): boolean => {
    if (!v || typeof v !== "object") return false;
    const w = v as Record<string, unknown>;
    if (w.casamentoId === ctx.casamentoId) return true;
    if (model === "casamento" && w.id === ctx.casamentoId) return true;
    return Object.values(w).some(busca);
  };
  // Em `create`, só vale o casamentoId no nível do próprio registro.
  return metodo === "create" ? alvo?.casamentoId === ctx.casamentoId : busca(alvo);
}

const dados: DadosContrato = {
  fornecedor: "Buffet",
  categoria: "ALIMENTACAO",
  termos: { valorTotal: new Decimal("3000"), entrada: new Decimal("0"), numeroParcelas: 3, primeiroVencimento: "2026-12-10", diaVencimento: null },
};

/** Contrato existente devolvido pelo findFirst no fluxo de atualização. */
const contratoExistente = {
  id: "CONTRATO_X",
  valorTotal: "1000.00",
  entrada: "0.00",
  diaVencimento: null,
  parcelas: [{ numero: 1, vencimento: new Date("2026-12-10T00:00:00Z"), pago: false }],
};

const convidado: DadosConvidado = { nome: "Família Silva", grupo: "Pais da noiva", quantidade: 4, status: "CONFIRMADO", mesa: null, observacao: null, presente: false };

const incluso: DadosIncluso = { descricao: "Mesas e cadeiras", categoria: "ESPACO", quantidade: 150, necessidadeId: "NEC_X" };
/** Respostas para os fluxos de inclusos: o contrato e a necessidade existem no casamento do contexto. */
const existe = { "contrato.findFirst": { id: "CONTRATO_X" }, "necessidade.findFirst": { id: "NEC_X" } };

const casos: Array<[string, (db: any) => Promise<unknown>, Record<string, unknown>?]> = [
  ["obterCasamento", (db) => dadosCasamento.obterCasamento(db, ctx)],
  ["listarMembros", (db) => dadosCasamento.listarMembros(db, ctx)],
  ["listarContratos", (db) => dadosContratos.listarContratos(db, ctx)],
  ["listarContratosComParcelas", (db) => dadosContratos.listarContratosComParcelas(db, ctx)],
  ["obterContrato", (db) => dadosContratos.obterContrato(db, ctx, "CONTRATO_X")],
  ["obterContratoComParcelas", (db) => dadosContratos.obterContratoComParcelas(db, ctx, "CONTRATO_X")],
  ["listarParcelas", (db) => dadosContratos.listarParcelas(db, ctx)],
  ["listarParcelas (por contrato)", (db) => dadosContratos.listarParcelas(db, ctx, { contratoId: "CONTRATO_X" })],
  ["listarParcelasComContrato", (db) => dadosContratos.listarParcelasComContrato(db, ctx)],
  ["obterParcela", (db) => dadosContratos.obterParcela(db, ctx, "PARCELA_X")],
  ["criarContrato", (db) => escritaContratos.criarContrato(db, ctx, dados)],
  ["atualizarContrato", (db) => escritaContratos.atualizarContrato(db, ctx, "CONTRATO_X", dados), { "contrato.findFirst": contratoExistente }],
  ["removerContrato", (db) => escritaContratos.removerContrato(db, ctx, "CONTRATO_X")],
  ["marcarParcela", (db) => escritaContratos.marcarParcela(db, ctx, "PARCELA_X", true)],
  ["atualizarCasamento", (db) => dadosCasamento.atualizarCasamento(db, ctx, { nomeNoivo1: "A", nomeNoivo2: "B", dataCasamento: null, orcamentoPlanejado: null })],
  ["definirTema", (db) => dadosCasamento.definirTema(db, ctx, "AZUL")],
  ["obterConvitePendente", (db) => dadosConvites.obterConvitePendente(db, ctx)],
  ["criarConvite", (db) => dadosConvites.criarConvite(db, ctx, "parceiro@x.com")],
  ["cancelarConvite", (db) => dadosConvites.cancelarConvite(db, ctx, "CONVITE_X")],
  ["listarTarefas", (db) => dadosTarefas.listarTarefas(db, ctx)],
  ["criarTarefa", (db) => dadosTarefas.criarTarefa(db, ctx, { titulo: "Bolo", fase: "SEIS_MESES" })],
  // mudando de fase → também consulta a próxima ordem na fase nova
  ["atualizarTarefa", (db) => dadosTarefas.atualizarTarefa(db, ctx, "TAREFA_X", { titulo: "Bolo", fase: "UM_MES" }), { "tarefa.findFirst": { fase: "SEIS_MESES" } }],
  ["marcarTarefa", (db) => dadosTarefas.marcarTarefa(db, ctx, "TAREFA_X", true)],
  ["removerTarefa", (db) => dadosTarefas.removerTarefa(db, ctx, "TAREFA_X")],
  ["listarConvidados", (db) => dadosConvidados.listarConvidados(db, ctx)],
  ["criarConvidado", (db) => dadosConvidados.criarConvidado(db, ctx, convidado)],
  ["atualizarConvidado", (db) => dadosConvidados.atualizarConvidado(db, ctx, "CONVIDADO_X", convidado)],
  ["removerConvidado", (db) => dadosConvidados.removerConvidado(db, ctx, "CONVIDADO_X")],
  ["listarNecessidades", (db) => dadosNecessidades.listarNecessidades(db, ctx)],
  ["criarNecessidade", (db) => dadosNecessidades.criarNecessidade(db, ctx, { nome: "Som", categoria: "MUSICA" })],
  ["atualizarNecessidade", (db) => dadosNecessidades.atualizarNecessidade(db, ctx, "NEC_X", { nome: "Som", categoria: null })],
  ["removerNecessidade", (db) => dadosNecessidades.removerNecessidade(db, ctx, "NEC_X")],
  ["sincronizarStatusNecessidades", (db) => dadosNecessidades.sincronizarStatusNecessidades(db, ctx)],
  ["listarInclusosDoContrato", (db) => dadosNecessidades.listarInclusosDoContrato(db, ctx, "CONTRATO_X")],
  ["criarIncluso", (db) => dadosNecessidades.criarIncluso(db, ctx, "CONTRATO_X", incluso), existe],
  ["atualizarIncluso", (db) => dadosNecessidades.atualizarIncluso(db, ctx, "ITEM_X", incluso), existe],
  ["removerIncluso", (db) => dadosNecessidades.removerIncluso(db, ctx, "ITEM_X")],
  ["importarConvidados", (db) => dadosConvidados.importarConvidados(db, ctx, [{ linha: 2, dados: convidado }, { linha: 3, dados: { ...convidado, nome: "Outro" } }])],
];

describe("camada de dados — escopo por casamentoId", () => {
  it.each(casos)("%s filtra pelo casamentoId do contexto", async (_nome, fn, respostas) => {
    const { db, chamadas } = dbGravador(respostas);
    await fn(db);
    expect(chamadas.length).toBeGreaterThan(0);
    // ItemIncluso não tem casamentoId: só pode ser CRIADO num contrato já conferido como do casamento do contexto.
    const contratosConferidos = new Set(
      chamadas.filter((c) => c.model === "contrato" && c.metodo === "findFirst" && c.args.where.casamentoId === ctx.casamentoId).map((c) => c.args.where.id),
    );
    for (const c of chamadas) {
      if (c.model === "itemIncluso" && c.metodo === "create") {
        expect(contratosConferidos.has(c.args.data.contratoId), "itemIncluso.create em contrato conferido").toBe(true);
        continue;
      }
      expect(filtraPorCasamento(c.args, c.model, c.metodo), `${c.model}.${c.metodo}`).toBe(true);
    }
  });

  it("obter* por id usam findFirst com id E casamento (nunca findUnique só por id)", async () => {
    const { db, chamadas } = dbGravador();
    await dadosContratos.obterContrato(db, ctx, "CONTRATO_X");
    await dadosContratos.obterParcela(db, ctx, "PARCELA_X");
    expect(chamadas.map((c) => c.metodo)).toEqual(["findFirst", "findFirst"]);
    expect(chamadas[0].args.where).toEqual({ id: "CONTRATO_X", casamentoId: "CASAMENTO_A" });
    expect(chamadas[1].args.where).toEqual({ id: "PARCELA_X", contrato: { casamentoId: "CASAMENTO_A" } });
  });

  it("escritas por id usam id E casamento no where", async () => {
    const { db, chamadas } = dbGravador({ "contrato.findFirst": contratoExistente });
    await escritaContratos.removerContrato(db, ctx, "C1");
    await escritaContratos.marcarParcela(db, ctx, "P1", true);
    await escritaContratos.atualizarContrato(db, ctx, "C1", dados);
    const where = chamadas.map((c) => [`${c.model}.${c.metodo}`, c.args.where]);
    expect(where).toEqual([
      ["contrato.deleteMany", { id: "C1", casamentoId: "CASAMENTO_A" }],
      ["parcela.updateMany", { id: "P1", contrato: { casamentoId: "CASAMENTO_A" } }],
      ["contrato.findFirst", { id: "C1", casamentoId: "CASAMENTO_A" }],
      ["contrato.update", { id: "C1", casamentoId: "CASAMENTO_A" }],
    ]);
  });

  it("todas as funções exportadas da camada de dados estão cobertas por este teste", () => {
    const exportadas = [dadosCasamento, dadosContratos, escritaContratos, dadosConvites, dadosTarefas, dadosConvidados, dadosNecessidades]
      .flatMap((m) => Object.entries(m).filter(([, v]) => typeof v === "function").map(([k]) => k))
      .sort();
    const cobertas = [...new Set(casos.map(([n]) => n.split(" ")[0]))].sort();
    expect(cobertas).toEqual(exportadas);
  });
});

describe("tarefas — escritas por id usam id E casamento", () => {
  it("atualizar/marcar/remover: where = { id, casamentoId }", async () => {
    const { db, chamadas } = dbGravador({ "tarefa.findFirst": { fase: "SEIS_MESES" } });
    await dadosTarefas.atualizarTarefa(db, ctx, "T1", { titulo: "Bolo", fase: "SEIS_MESES" });
    await dadosTarefas.marcarTarefa(db, ctx, "T1", true);
    await dadosTarefas.removerTarefa(db, ctx, "T1");
    expect(chamadas.map((c) => [`${c.model}.${c.metodo}`, c.args.where])).toEqual([
      ["tarefa.findFirst", { id: "T1", casamentoId: "CASAMENTO_A" }],
      ["tarefa.updateMany", { id: "T1", casamentoId: "CASAMENTO_A" }],
      ["tarefa.updateMany", { id: "T1", casamentoId: "CASAMENTO_A" }],
      ["tarefa.deleteMany", { id: "T1", casamentoId: "CASAMENTO_A" }],
    ]);
  });

  it("tarefa de outro casamento (nada casa) → false, sem alterar nada", async () => {
    const { db, chamadas } = dbGravador({ "tarefa.findFirst": null, "tarefa.updateMany": { count: 0 }, "tarefa.deleteMany": { count: 0 } });
    expect(await dadosTarefas.atualizarTarefa(db, ctx, "T_B", { titulo: "x", fase: "UM_MES" })).toBe(false);
    expect(chamadas.map((c) => c.metodo)).toEqual(["findFirst"]);
    expect(await dadosTarefas.marcarTarefa(db, ctx, "T_B", true)).toBe(false);
    expect(await dadosTarefas.removerTarefa(db, ctx, "T_B")).toBe(false);
  });

  it("criar: vai para o fim da fase (max(ordem) + 1; fase vazia → 0)", async () => {
    const cheio = dbGravador({ "tarefa.aggregate": { _max: { ordem: 4 } } });
    await dadosTarefas.criarTarefa(cheio.db, ctx, { titulo: "Bolo", fase: "SEIS_MESES" });
    expect(cheio.chamadas[1].args.data).toEqual({ casamentoId: "CASAMENTO_A", fase: "SEIS_MESES", titulo: "Bolo", ordem: 5 });
    const vazio = dbGravador({ "tarefa.aggregate": { _max: { ordem: null } } });
    await dadosTarefas.criarTarefa(vazio.db, ctx, { titulo: "Bolo", fase: "SEIS_MESES" });
    expect(vazio.chamadas[1].args.data.ordem).toBe(0);
  });

  it("editar sem mudar de fase mantém a posição; mudando, vai para o fim da fase nova", async () => {
    const mesma = dbGravador({ "tarefa.findFirst": { fase: "SEIS_MESES" } });
    await dadosTarefas.atualizarTarefa(mesma.db, ctx, "T1", { titulo: "Novo", fase: "SEIS_MESES" });
    expect(mesma.chamadas.at(-1)!.args.data).toEqual({ titulo: "Novo", fase: "SEIS_MESES" });
    const outra = dbGravador({ "tarefa.findFirst": { fase: "SEIS_MESES" }, "tarefa.aggregate": { _max: { ordem: 2 } } });
    await dadosTarefas.atualizarTarefa(outra.db, ctx, "T1", { titulo: "Novo", fase: "UM_MES" });
    expect(outra.chamadas[1].args.where).toEqual({ casamentoId: "CASAMENTO_A", fase: "UM_MES" });
    expect(outra.chamadas.at(-1)!.args.data).toEqual({ titulo: "Novo", fase: "UM_MES", ordem: 3 });
  });
});

describe("convidados — escritas por id e importação", () => {
  it("editar/remover usam { id, casamentoId }; id de outro casamento → false", async () => {
    const { db, chamadas } = dbGravador({ "convidado.updateMany": { count: 0 }, "convidado.deleteMany": { count: 0 } });
    expect(await dadosConvidados.atualizarConvidado(db, ctx, "C_B", convidado)).toBe(false);
    expect(await dadosConvidados.removerConvidado(db, ctx, "C_B")).toBe(false);
    expect(chamadas.map((c) => c.args.where)).toEqual([
      { id: "C_B", casamentoId: "CASAMENTO_A" },
      { id: "C_B", casamentoId: "CASAMENTO_A" },
    ]);
  });

  it("criar/importar: o casamentoId vem do CONTEXTO, mesmo que os dados tragam outro", async () => {
    const { db, chamadas } = dbGravador({ "convidado.createMany": { count: 1 } });
    const intruso = { ...convidado, casamentoId: "CASAMENTO_B" } as DadosConvidado;
    await dadosConvidados.criarConvidado(db, ctx, intruso);
    await dadosConvidados.importarConvidados(db, ctx, [{ linha: 2, dados: intruso }]);
    expect(chamadas[0].args.data.casamentoId).toBe("CASAMENTO_A");
    expect(chamadas[1].args.where).toEqual({ casamentoId: "CASAMENTO_A" }); // duplicados: só a lista DESTE casamento
    expect(chamadas[2].args.data[0].casamentoId).toBe("CASAMENTO_A");
  });

  it("importar lista vazia não toca no banco", async () => {
    const { db, chamadas } = dbGravador();
    expect(await dadosConvidados.importarConvidados(db, ctx, [])).toEqual({ importados: 0, duplicados: [] });
    expect(chamadas).toEqual([]);
  });
});

describe("necessidades e inclusos — regras de escopo", () => {
  it("vincular a uma necessidade de OUTRO casamento → NECESSIDADE_NAO_ENCONTRADA, nada é gravado", async () => {
    const { db, chamadas } = dbGravador({ "contrato.findFirst": { id: "CONTRATO_X" }, "necessidade.findFirst": null });
    expect(await dadosNecessidades.criarIncluso(db, ctx, "CONTRATO_X", { ...incluso, necessidadeId: "NEC_DO_B" })).toEqual({ ok: false, motivo: "NECESSIDADE_NAO_ENCONTRADA" });
    expect(await dadosNecessidades.atualizarIncluso(db, ctx, "ITEM_X", { ...incluso, necessidadeId: "NEC_DO_B" })).toEqual({ ok: false, motivo: "NECESSIDADE_NAO_ENCONTRADA" });
    expect(chamadas.filter((c) => c.metodo !== "findFirst")).toEqual([]);
    expect(chamadas.find((c) => c.model === "necessidade")!.args.where).toEqual({ id: "NEC_DO_B", casamentoId: "CASAMENTO_A" });
  });

  it("incluir item em contrato de OUTRO casamento → CONTRATO_NAO_ENCONTRADO", async () => {
    const { db, chamadas } = dbGravador({ "contrato.findFirst": null });
    expect(await dadosNecessidades.criarIncluso(db, ctx, "CONTRATO_DO_B", incluso)).toEqual({ ok: false, motivo: "CONTRATO_NAO_ENCONTRADO" });
    expect(chamadas.map((c) => `${c.model}.${c.metodo}`)).toEqual(["contrato.findFirst"]);
  });

  it("sem vínculo (necessidadeId null) não consulta necessidade", async () => {
    const { db, chamadas } = dbGravador({ "contrato.findFirst": { id: "CONTRATO_X" } });
    expect(await dadosNecessidades.criarIncluso(db, ctx, "CONTRATO_X", { ...incluso, necessidadeId: null })).toEqual({ ok: true });
    expect(chamadas.some((c) => c.model === "necessidade" && c.metodo === "findFirst")).toBe(false);
  });

  it("toda escrita de item ressincroniza o status (COBERTO se há vínculo, ABERTO se não há) — só neste casamento", async () => {
    for (const fn of [
      (db: any) => dadosNecessidades.criarIncluso(db, ctx, "CONTRATO_X", incluso),
      (db: any) => dadosNecessidades.atualizarIncluso(db, ctx, "ITEM_X", incluso),
      (db: any) => dadosNecessidades.removerIncluso(db, ctx, "ITEM_X"),
    ]) {
      const { db, chamadas } = dbGravador(existe);
      await fn(db);
      const sync = chamadas.filter((c) => c.model === "necessidade" && c.metodo === "updateMany").map((c) => c.args);
      expect(sync).toEqual([
        { where: { casamentoId: "CASAMENTO_A", status: "ABERTO", inclusos: { some: {} } }, data: { status: "COBERTO" } },
        { where: { casamentoId: "CASAMENTO_A", status: "COBERTO", inclusos: { none: {} } }, data: { status: "ABERTO" } },
      ]);
    }
  });

  it("item não encontrado (de outro casamento) não ressincroniza nada", async () => {
    const { db, chamadas } = dbGravador({ "itemIncluso.deleteMany": { count: 0 }, "itemIncluso.updateMany": { count: 0 } });
    expect(await dadosNecessidades.removerIncluso(db, ctx, "ITEM_B")).toBe(false);
    expect(await dadosNecessidades.atualizarIncluso(db, ctx, "ITEM_B", { ...incluso, necessidadeId: null })).toEqual({ ok: false, motivo: "ITEM_NAO_ENCONTRADO" });
    expect(chamadas.map((c) => `${c.model}.${c.metodo}`)).toEqual(["itemIncluso.deleteMany", "itemIncluso.updateMany"]);
    expect(chamadas[0].args.where).toEqual({ id: "ITEM_B", contrato: { casamentoId: "CASAMENTO_A" } });
  });
});

describe("regras de escrita (com banco falso)", () => {
  it("criarContrato grava valores como texto com 2 casas e as parcelas geradas", async () => {
    const { db, chamadas } = dbGravador();
    await escritaContratos.criarContrato(db, ctx, {
      ...dados,
      termos: { ...dados.termos, valorTotal: new Decimal("1000"), numeroParcelas: 3 },
    });
    const data = chamadas[0].args.data;
    expect(data).toMatchObject({ casamentoId: "CASAMENTO_A", valorTotal: "1000.00", entrada: "0.00" });
    expect(data.parcelas.create.map((p: any) => p.valor)).toEqual(["333.34", "333.33", "333.33"]);
    expect(data.parcelas.create[0].vencimento).toEqual(new Date("2026-12-10T00:00:00Z"));
  });

  it("atualizar: contrato de outro casamento (findFirst null) → NAO_ENCONTRADO, sem update", async () => {
    const { db, chamadas } = dbGravador({ "contrato.findFirst": null });
    expect(await escritaContratos.atualizarContrato(db, ctx, "C1", dados)).toEqual({ ok: false, motivo: "NAO_ENCONTRADO" });
    expect(chamadas.map((c) => c.metodo)).toEqual(["findFirst"]);
  });

  it("atualizar: mudar termos com parcela paga → TERMOS_COM_PAGAMENTO, sem update", async () => {
    const pago = { ...contratoExistente, parcelas: [{ ...contratoExistente.parcelas[0], pago: true }] };
    const { db, chamadas } = dbGravador({ "contrato.findFirst": pago });
    expect(await escritaContratos.atualizarContrato(db, ctx, "C1", dados)).toEqual({ ok: false, motivo: "TERMOS_COM_PAGAMENTO" });
    expect(chamadas.map((c) => c.metodo)).toEqual(["findFirst"]);
  });

  it("atualizar: só nome/categoria com parcela paga → permitido e NÃO mexe nas parcelas", async () => {
    const pago = { ...contratoExistente, parcelas: [{ ...contratoExistente.parcelas[0], pago: true }] };
    const mesmosTermos: DadosContrato = {
      fornecedor: "Novo nome",
      categoria: "OUTROS",
      termos: { valorTotal: new Decimal("1000"), entrada: new Decimal("0"), numeroParcelas: 1, primeiroVencimento: "2026-12-10", diaVencimento: null },
    };
    const { db, chamadas } = dbGravador({ "contrato.findFirst": pago });
    expect(await escritaContratos.atualizarContrato(db, ctx, "C1", mesmosTermos)).toEqual({ ok: true, parcelasRegeradas: false });
    expect(chamadas[1].args.data).toEqual({ fornecedor: "Novo nome", categoria: "OUTROS" });
  });

  it("atualizar: termos novos sem pagamento → regera parcelas (apaga as antigas DESTE contrato e cria as novas)", async () => {
    const { db, chamadas } = dbGravador({ "contrato.findFirst": contratoExistente });
    expect(await escritaContratos.atualizarContrato(db, ctx, "C1", dados)).toEqual({ ok: true, parcelasRegeradas: true });
    const data = chamadas[1].args.data;
    expect(data.parcelas.deleteMany).toEqual({});
    expect(data.parcelas.create).toHaveLength(3);
    expect(data.valorTotal).toBe("3000.00");
  });

  it("marcarParcela: pago grava dataPagamento; desmarcar limpa", async () => {
    const { db, chamadas } = dbGravador();
    const quando = new Date("2026-11-19T15:00:00Z");
    await escritaContratos.marcarParcela(db, ctx, "P1", true, quando);
    await escritaContratos.marcarParcela(db, ctx, "P1", false);
    expect(chamadas.map((c) => c.args.data)).toEqual([{ pago: true, dataPagamento: quando }, { pago: false, dataPagamento: null }]);
  });

  it("remover/marcar retornam false quando nada casa (id de outro casamento)", async () => {
    const { db } = dbGravador({ "contrato.deleteMany": { count: 0 }, "parcela.updateMany": { count: 0 } });
    expect(await escritaContratos.removerContrato(db, ctx, "C1")).toBe(false);
    expect(await escritaContratos.marcarParcela(db, ctx, "P1", true)).toBe(false);
  });
});
