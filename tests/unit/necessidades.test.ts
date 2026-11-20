// Necessidades e Inclusos (Etapa 11) — catálogo padrão, status derivado, progresso, filtros, formulários e semeadura.
import { describe, expect, it } from "vitest";
import { CATEGORIAS } from "@/lib/contratos/categorias";
import { TEMPLATE_NECESSIDADES, necessidadesDoTemplate } from "@/lib/necessidades/template";
import { calcularProgressoNecessidades, prepararNecessidades, secoes, statusDerivado, type NecessidadeComInclusos } from "@/lib/necessidades/progresso";
import { LIMITES_NECESSIDADE, interpretarInclusoForm, interpretarNecessidadeForm, lerCampos } from "@/lib/necessidades/formulario";
import { popularCasamentosSemNecessidades, semearNecessidades } from "@/server/necessidades/semear";
import { dbGravador } from "./_fakes";

describe("catálogo padrão", () => {
  it("20 necessidades, com nomes únicos e categoria válida", () => {
    expect(TEMPLATE_NECESSIDADES).toHaveLength(20);
    const nomes = TEMPLATE_NECESSIDADES.map((n) => n.nome);
    expect(new Set(nomes).size).toBe(nomes.length);
    for (const n of TEMPLATE_NECESSIDADES) {
      expect(CATEGORIAS).toContain(n.categoria);
      expect(interpretarNecessidadeForm({ nome: n.nome, categoria: n.categoria })).toEqual({ ok: true, dados: { nome: n.nome, categoria: n.categoria } });
    }
  });

  it("cobre a lista pedida (mesas, cadeiras, cozinha, som, iluminação, buffet, decoração, fotografia, bolo, convites, DJ, celebrante)", () => {
    const tudo = TEMPLATE_NECESSIDADES.map((n) => n.nome.toLowerCase()).join(" | ");
    for (const termo of ["mesas", "cadeiras", "cozinha", "som", "iluminação", "buffet", "decoração", "fotografia", "bolo", "convites", "dj", "celebrante"]) {
      expect(tudo, termo).toContain(termo);
    }
  });

  it("cópia nova a cada chamada", () => {
    const a = necessidadesDoTemplate();
    a[0].nome = "mexido";
    expect(necessidadesDoTemplate()[0].nome).toBe("Mesas e cadeiras");
  });
});

const nec = (id: string, nome: string, fornecedores: string[] = [], categoria: NecessidadeComInclusos["categoria"] = null): NecessidadeComInclusos => ({
  id,
  nome,
  categoria,
  inclusos: fornecedores.map((f) => ({ contrato: { id: `c-${f}`, fornecedor: f } })),
});

describe("status DERIVADO dos inclusos", () => {
  it("COBERTO ⇔ há pelo menos um item incluso vinculado", () => {
    expect(statusDerivado({ inclusos: [] })).toBe("ABERTO");
    expect(statusDerivado({ inclusos: [{}] })).toBe("COBERTO");
    expect(statusDerivado({ inclusos: [{}, {}] })).toBe("COBERTO");
  });

  it("'Incluso: [Fornecedor]' sem repetir o fornecedor (2 itens do mesmo contrato)", () => {
    const [n] = prepararNecessidades([nec("1", "Mesas e cadeiras", ["Espaço Chácara Recanto", "Espaço Chácara Recanto", "Locadora X"])]);
    expect(n.status).toBe("COBERTO");
    expect(n.fornecedores.map((f) => f.fornecedor)).toEqual(["Espaço Chácara Recanto", "Locadora X"]);
  });

  it("ordena por categoria (ordem do enum) e depois por nome; sem categoria vai para o fim", () => {
    const l = prepararNecessidades([nec("1", "Zebra", [], null), nec("2", "Som", [], "MUSICA"), nec("3", "Mesas", [], "ESPACO"), nec("4", "Cozinha", [], "ESPACO")]);
    expect(l.map((n) => n.nome)).toEqual(["Cozinha", "Mesas", "Som", "Zebra"]);
  });
});

describe("progresso e filtros", () => {
  const lista = prepararNecessidades([
    ...Array.from({ length: 14 }, (_, i) => nec(`c${i}`, `Coberta ${i}`, ["F"])),
    ...Array.from({ length: 6 }, (_, i) => nec(`a${i}`, `Aberta ${i}`)),
  ]);

  it("mockup: 14 de 20 cobertas, 6 em aberto, 70%", () => {
    expect(calcularProgressoNecessidades(lista)).toEqual({ total: 20, cobertas: 14, abertas: 6, percentual: 70 });
  });

  it("sem necessidades → 0 de 0, 0% (sem divisão por zero); arredonda para baixo", () => {
    expect(calcularProgressoNecessidades([])).toEqual({ total: 0, cobertas: 0, abertas: 0, percentual: 0 });
    expect(calcularProgressoNecessidades([{ status: "COBERTO" }, { status: "COBERTO" }, { status: "ABERTO" }]).percentual).toBe(66);
  });

  it("Todas: as duas seções; Em aberto: só lacunas; Cobertas: só cobertas", () => {
    const todas = secoes(lista, "todas");
    expect([todas.abertas?.length, todas.cobertas?.length]).toEqual([6, 14]);
    expect(secoes(lista, "abertas")).toMatchObject({ cobertas: null });
    expect(secoes(lista, "abertas").abertas?.every((n) => n.status === "ABERTO")).toBe(true);
    expect(secoes(lista, "cobertas")).toMatchObject({ abertas: null });
    expect(secoes(lista, "cobertas").cobertas?.every((n) => n.status === "COBERTO")).toBe(true);
  });
});

describe("formulários", () => {
  it("necessidade: nome obrigatório (normalizado), categoria opcional e validada", () => {
    expect(interpretarNecessidadeForm({ nome: "  Gerador   de energia ", categoria: "" })).toEqual({ ok: true, dados: { nome: "Gerador de energia", categoria: null } });
    expect(interpretarNecessidadeForm({ nome: "", categoria: "" })).toMatchObject({ ok: false, erros: { nome: expect.any(String) } });
    expect(interpretarNecessidadeForm({ nome: "x".repeat(LIMITES_NECESSIDADE.nome + 1), categoria: "" })).toMatchObject({ ok: false });
    expect(interpretarNecessidadeForm({ nome: "Som", categoria: "INVENTADA" })).toMatchObject({ ok: false, erros: { categoria: expect.any(String) } });
    expect(interpretarNecessidadeForm(null)).toMatchObject({ ok: false });
  });

  it("incluso: descrição obrigatória; quantidade, categoria e necessidade opcionais", () => {
    expect(interpretarInclusoForm({ descricao: "Mesas e cadeiras", categoria: "ESPACO", quantidade: "150", necessidadeId: "N1" })).toEqual({
      ok: true,
      dados: { descricao: "Mesas e cadeiras", categoria: "ESPACO", quantidade: 150, necessidadeId: "N1" },
    });
    expect(interpretarInclusoForm({ descricao: "Som", categoria: "", quantidade: "", necessidadeId: "" })).toEqual({
      ok: true,
      dados: { descricao: "Som", categoria: null, quantidade: null, necessidadeId: null },
    });
  });

  it("incluso: recusa descrição vazia, quantidade fora de 1–9999 ou não inteira, categoria inventada", () => {
    const erros = (v: Record<string, string>) => {
      const r = interpretarInclusoForm({ descricao: "Ok", categoria: "", quantidade: "", necessidadeId: "", ...v });
      return r.ok ? {} : r.erros;
    };
    expect(erros({ descricao: " " })).toHaveProperty("descricao");
    expect(erros({ quantidade: "0" })).toHaveProperty("quantidade");
    expect(erros({ quantidade: "1.5" })).toHaveProperty("quantidade");
    expect(erros({ quantidade: "10000" })).toHaveProperty("quantidade");
    expect(erros({ categoria: "X" })).toHaveProperty("categoria");
  });

  it("lê os campos do FormData", () => {
    const fd = new FormData();
    fd.set("nome", "Som");
    expect(lerCampos(fd, ["nome", "categoria"] as const)).toEqual({ nome: "Som", categoria: "" });
  });
});

describe("semeadura do catálogo (banco falso)", () => {
  it("casamento sem necessidades → cria as 20, TODAS com o casamentoId dele (status ABERTO pelo padrão do banco)", async () => {
    const { db, chamadas } = dbGravador({ "necessidade.count": 0, "necessidade.createMany": { count: 20 } });
    expect(await semearNecessidades(db, "CASAMENTO_A")).toBe(20);
    const linhas = chamadas[1].args.data as Array<Record<string, unknown>>;
    expect(linhas).toHaveLength(20);
    expect(linhas.every((l) => l.casamentoId === "CASAMENTO_A" && l.status === undefined)).toBe(true);
  });

  it("idempotente: já tem necessidades → não cria nada", async () => {
    const { db, chamadas } = dbGravador({ "necessidade.count": 3 });
    expect(await semearNecessidades(db, "CASAMENTO_A")).toBe(0);
    expect(chamadas.map((c) => c.metodo)).toEqual(["count"]);
  });

  it("popular existentes: só casamentos SEM necessidades; --seco não grava", async () => {
    const { db: tx, chamadas } = dbGravador({ "necessidade.count": 0, "necessidade.createMany": { count: 20 } });
    let consulta: unknown;
    let transacoes = 0;
    const db = {
      casamento: { findMany: async (args: unknown) => ((consulta = args), [{ id: "C1" }]) },
      $transaction: async (fn: (t: typeof tx) => Promise<number>) => (transacoes++, fn(tx)),
    } as unknown as Parameters<typeof popularCasamentosSemNecessidades>[0];
    expect(await popularCasamentosSemNecessidades(db)).toEqual({ casamentos: 1, necessidadesCriadas: 20 });
    expect(consulta).toMatchObject({ where: { necessidades: { none: {} } } });
    expect(chamadas.find((c) => c.metodo === "createMany")!.args.data[0].casamentoId).toBe("C1");
    transacoes = 0;
    expect(await popularCasamentosSemNecessidades(db, { seco: true })).toEqual({ casamentos: 1, necessidadesCriadas: 20 });
    expect(transacoes).toBe(0);
  });

  it("onboarding: o casamento novo já recebe checklist E necessidades", async () => {
    const { criarCasamentoInicial } = await import("@/server/onboarding");
    const { db, chamadas } = dbGravador({ "membership.findFirst": null, "casamento.create": { id: "NOVO" } });
    await criarCasamentoInicial(db, "u1", { nomeNoivo1: "A", nomeNoivo2: "B", dataCasamento: null, orcamentoPlanejado: null });
    const criadas = chamadas.filter((c) => c.metodo === "createMany").map((c) => [c.model, c.args.data.length, c.args.data[0].casamentoId]);
    expect(criadas).toEqual([
      ["tarefa", 33, "NOVO"],
      ["necessidade", 20, "NOVO"],
    ]);
  });
});
