// Checklist (Etapa 9) — template padrão, cálculo de progresso, filtros, fase atual, formulário e semeadura.
import { describe, expect, it } from "vitest";
import { FASES, INFO_FASE, faseAtual, inicioDaFase, type Fase } from "@/lib/checklist/fases";
import { TEMPLATE_CHECKLIST, tarefasDoTemplate } from "@/lib/checklist/template";
import { agruparPorFase, aplicarFiltro, calcularProgresso, type TarefaItem } from "@/lib/checklist/progresso";
import { TITULO_MAX, interpretarTarefaForm, lerFormTarefa } from "@/lib/checklist/formulario";
import { popularCasamentosSemChecklist, semearChecklist } from "@/server/checklist/semear";
import { dbGravador } from "./_fakes";

describe("template padrão", () => {
  const todas = tarefasDoTemplate();

  it("tem 33 tarefas, todas as 8 fases com pelo menos uma", () => {
    expect(todas).toHaveLength(33);
    for (const f of FASES) expect(TEMPLATE_CHECKLIST[f].length, f).toBeGreaterThan(0);
    expect(Object.keys(TEMPLATE_CHECKLIST).sort()).toEqual([...FASES].sort());
  });

  it("começa pelas tarefas do mockup (12 e 10 meses)", () => {
    expect(TEMPLATE_CHECKLIST.DOZE_MESES).toEqual([
      "Definir o orçamento total",
      "Primeira lista de convidados",
      "Visitar e fechar o local",
      "Contratar cerimonialista",
      "Definir o celebrante",
    ]);
    expect(TEMPLATE_CHECKLIST.DEZ_MESES.slice(0, 3)).toEqual(["Buffet", "Fotografia e vídeo", "Enviar o save the date"]);
  });

  it("vem na ordem das fases; a `ordem` recomeça em 0 em cada fase e não tem buracos", () => {
    expect(todas.map((t) => FASES.indexOf(t.fase))).toEqual([...todas.map((t) => FASES.indexOf(t.fase))].sort((a, b) => a - b));
    for (const f of FASES) {
      expect(todas.filter((t) => t.fase === f).map((t) => t.ordem)).toEqual(TEMPLATE_CHECKLIST[f].map((_, i) => i));
    }
  });

  it("títulos válidos para o formulário: sem repetidos, sem espaços sobrando, dentro do limite", () => {
    const titulos = todas.map((t) => t.titulo);
    expect(new Set(titulos).size).toBe(titulos.length);
    for (const t of todas) {
      const r = interpretarTarefaForm({ titulo: t.titulo, fase: t.fase });
      expect(r, t.titulo).toEqual({ ok: true, dados: { titulo: t.titulo, fase: t.fase } });
      expect(t.titulo.length).toBeLessThanOrEqual(TITULO_MAX);
    }
  });

  it("chamar de novo devolve uma lista nova (mexer numa não altera o template)", () => {
    const a = tarefasDoTemplate();
    a[0].titulo = "alterado";
    expect(tarefasDoTemplate()[0].titulo).toBe("Definir o orçamento total");
  });
});

const t = (id: string, fase: Fase, concluida: boolean, ordem = 0, titulo = id): TarefaItem => ({ id, fase, titulo, concluida, ordem });

describe("cálculo de progresso", () => {
  it("mockup: 9 de 33 → 27% concluído, faltam 24", () => {
    const lista = Array.from({ length: 33 }, (_, i) => ({ concluida: i < 9 }));
    expect(calcularProgresso(lista)).toEqual({ total: 33, concluidas: 9, faltam: 24, percentual: 27 });
  });

  it("sem tarefas → 0/0 e 0% (sem divisão por zero)", () => {
    expect(calcularProgresso([])).toEqual({ total: 0, concluidas: 0, faltam: 0, percentual: 0 });
  });

  it("arredonda PARA BAIXO: só chega a 100% com tudo concluído", () => {
    const quase = Array.from({ length: 200 }, (_, i) => ({ concluida: i < 199 })); // 99,5%
    expect(calcularProgresso(quase).percentual).toBe(99);
    expect(calcularProgresso([{ concluida: true }, { concluida: true }]).percentual).toBe(100);
    expect(calcularProgresso([{ concluida: true }, { concluida: false }, { concluida: false }]).percentual).toBe(33);
  });

  it("agrupa por fase na ordem 12 meses → semana, ordenando por `ordem` dentro da fase", () => {
    const grupos = agruparPorFase([t("b", "DEZ_MESES", false, 1), t("x", "NA_SEMANA", true), t("a", "DEZ_MESES", true, 0)]);
    expect(grupos.map((g) => g.fase)).toEqual([...FASES]);
    const dez = grupos.find((g) => g.fase === "DEZ_MESES")!;
    expect(dez.tarefas.map((x) => x.id)).toEqual(["a", "b"]);
    expect(dez).toMatchObject({ total: 2, concluidas: 1, completa: false });
  });

  it("fase 'concluída' só quando TODAS as tarefas dela estão feitas (fase vazia não conta)", () => {
    const grupos = agruparPorFase([t("a", "DOZE_MESES", true), t("b", "DOZE_MESES", true, 1)]);
    expect(grupos[0]).toMatchObject({ concluidas: 2, total: 2, completa: true });
    expect(grupos[1]).toMatchObject({ total: 0, completa: false });
  });
});

describe("filtros da tela", () => {
  const grupos = agruparPorFase([t("a", "DOZE_MESES", true), t("b", "DOZE_MESES", false, 1), t("c", "SEIS_MESES", true)]);

  it("Todas: mostra só as fases com tarefas", () => {
    expect(aplicarFiltro(grupos, { fase: null, esconderConcluidas: false }).map((g) => g.fase)).toEqual(["DOZE_MESES", "SEIS_MESES"]);
  });

  it("filtrar por fase: só aquela fase (mesmo vazia, para mostrar 'nenhuma tarefa')", () => {
    expect(aplicarFiltro(grupos, { fase: "SEIS_MESES", esconderConcluidas: false }).map((g) => g.fase)).toEqual(["SEIS_MESES"]);
    expect(aplicarFiltro(grupos, { fase: "UM_MES", esconderConcluidas: false })).toMatchObject([{ fase: "UM_MES", total: 0, visiveis: [] }]);
  });

  it("esconder concluídas: some com as linhas, mas o contador X/Y da fase continua o real", () => {
    const r = aplicarFiltro(grupos, { fase: null, esconderConcluidas: true });
    expect(r[0].visiveis.map((x) => x.id)).toEqual(["b"]);
    expect(r[0]).toMatchObject({ concluidas: 1, total: 2 });
    expect(r[1]).toMatchObject({ fase: "SEIS_MESES", completa: true, visiveis: [] });
  });
});

describe("fase atual (chip 'agora')", () => {
  const casamento = "2027-10-10";
  it.each([
    ["2026-01-01", "DOZE_MESES"], // mais de 12 meses antes → ainda é a de 12 meses
    ["2026-10-10", "DOZE_MESES"],
    ["2026-12-09", "DOZE_MESES"],
    ["2026-12-10", "DEZ_MESES"], //   exatamente 10 meses antes
    ["2027-04-10", "SEIS_MESES"],
    ["2027-09-09", "DOIS_MESES"],
    ["2027-09-10", "UM_MES"],
    ["2027-10-02", "UM_MES"],
    ["2027-10-03", "NA_SEMANA"], //   7 dias antes
    ["2027-10-10", "NA_SEMANA"], //   no dia
  ] as const)("hoje %s → %s", (hoje, esperado) => {
    expect(faseAtual(casamento, hoje)).toBe(esperado);
  });

  it("sem data do casamento, ou depois dele → nenhuma fase destacada", () => {
    expect(faseAtual(null, "2027-01-01")).toBeNull();
    expect(faseAtual(casamento, "2027-10-11")).toBeNull();
  });

  it("início das fases respeita fim de mês (casamento dia 31)", () => {
    expect(inicioDaFase("UM_MES", "2027-03-31")).toBe("2027-02-28");
    expect(inicioDaFase("NA_SEMANA", "2027-03-03")).toBe("2027-02-24");
  });

  it("toda fase tem título e rótulo de chip", () => {
    for (const f of FASES) {
      expect(INFO_FASE[f].titulo).toBeTruthy();
      expect(INFO_FASE[f].chip).toBeTruthy();
    }
  });
});

describe("formulário de tarefa", () => {
  it("aceita título + fase e normaliza os espaços", () => {
    expect(interpretarTarefaForm({ titulo: "  Comprar   sapatos ", fase: "DOIS_MESES" })).toEqual({
      ok: true,
      dados: { titulo: "Comprar sapatos", fase: "DOIS_MESES" },
    });
  });

  it("recusa título vazio, longo demais, fase inexistente e entrada malformada", () => {
    expect(interpretarTarefaForm({ titulo: "   ", fase: "UM_MES" })).toEqual({ ok: false, erros: { titulo: "Informe a tarefa." } });
    expect(interpretarTarefaForm({ titulo: "x".repeat(TITULO_MAX + 1), fase: "UM_MES" })).toMatchObject({ ok: false, erros: { titulo: expect.any(String) } });
    expect(interpretarTarefaForm({ titulo: "Ok", fase: "TRES_MESES" })).toEqual({ ok: false, erros: { fase: "Escolha a fase." } });
    expect(interpretarTarefaForm({ titulo: 1, fase: [] })).toMatchObject({ ok: false });
    expect(interpretarTarefaForm(null)).toMatchObject({ ok: false });
  });

  it("lê o FormData (campos ausentes viram texto vazio)", () => {
    const fd = new FormData();
    fd.set("titulo", "Bolo");
    expect(lerFormTarefa(fd)).toEqual({ titulo: "Bolo", fase: "" });
  });
});

describe("semeadura do template (banco falso)", () => {
  it("casamento sem tarefas → cria as 33, TODAS com o casamentoId dele", async () => {
    const { db, chamadas } = dbGravador({ "tarefa.count": 0, "tarefa.createMany": { count: 33 } });
    expect(await semearChecklist(db, "CASAMENTO_A")).toBe(33);
    expect(chamadas.map((c) => `${c.model}.${c.metodo}`)).toEqual(["tarefa.count", "tarefa.createMany"]);
    expect(chamadas[0].args.where).toEqual({ casamentoId: "CASAMENTO_A" });
    const linhas = chamadas[1].args.data as Array<{ casamentoId: string; titulo: string; concluida?: boolean }>;
    expect(linhas).toHaveLength(33);
    expect(linhas.every((l) => l.casamentoId === "CASAMENTO_A")).toBe(true);
    expect(linhas.every((l) => l.concluida === undefined)).toBe(true); // nasce pendente (default do banco)
  });

  it("idempotente: casamento que já tem tarefas (mesmo editadas) não recebe nada", async () => {
    const { db, chamadas } = dbGravador({ "tarefa.count": 4 });
    expect(await semearChecklist(db, "CASAMENTO_A")).toBe(0);
    expect(chamadas.map((c) => c.metodo)).toEqual(["count"]);
  });

  it("popular existentes: só os casamentos SEM tarefas, cada um na sua transação; --seco não grava", async () => {
    const { db: tx, chamadas } = dbGravador({ "tarefa.count": 0, "tarefa.createMany": { count: 33 } });
    const alvos = [{ id: "C1" }, { id: "C2" }];
    let consulta: unknown;
    let transacoes = 0;
    const db = {
      casamento: { findMany: async (args: unknown) => ((consulta = args), alvos) },
      $transaction: async (fn: (t: typeof tx) => Promise<number>) => (transacoes++, fn(tx)),
    } as unknown as Parameters<typeof popularCasamentosSemChecklist>[0];

    expect(await popularCasamentosSemChecklist(db)).toEqual({ casamentos: 2, tarefasCriadas: 66 });
    expect(consulta).toMatchObject({ where: { tarefas: { none: {} } } });
    expect(transacoes).toBe(2);
    expect(chamadas.filter((c) => c.metodo === "createMany").map((c) => c.args.data[0].casamentoId)).toEqual(["C1", "C2"]);

    transacoes = 0;
    expect(await popularCasamentosSemChecklist(db, { seco: true })).toEqual({ casamentos: 2, tarefasCriadas: 66 });
    expect(transacoes).toBe(0);
  });

  it("onboarding: o casamento criado já recebe o checklist padrão (mesma transação)", async () => {
    const { criarCasamentoInicial } = await import("@/server/onboarding");
    const { db, chamadas } = dbGravador({ "membership.findFirst": null, "casamento.create": { id: "NOVO" }, "tarefa.count": 0 });
    expect(await criarCasamentoInicial(db, "u1", { nomeNoivo1: "A", nomeNoivo2: "B", dataCasamento: null, orcamentoPlanejado: null })).toEqual({
      ok: true,
      casamentoId: "NOVO",
    });
    const criadas = chamadas.find((c) => c.metodo === "createMany")!.args.data as Array<{ casamentoId: string }>;
    expect(criadas).toHaveLength(33);
    expect(new Set(criadas.map((c) => c.casamentoId))).toEqual(new Set(["NOVO"]));
  });
});
