// Convidados (Etapa 10) — custo por pessoa/grupo, CSV (leitor próprio), formulário, status e impressão.
import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { dividir, resumirConvidados, type ConvidadoParaCalculo } from "@/lib/convidados/custos";
import { MAX_LINHAS_CSV, detectarSeparador, interpretarCsvConvidados, lerCsv } from "@/lib/convidados/csv";
import { LIMITES, interpretarConvidadoForm, interpretarQuantidade, lerFormConvidado } from "@/lib/convidados/formulario";
import { interpretarStatus } from "@/lib/convidados/status";
import { agruparParaImpressao, type ConvidadoImpressao } from "@/lib/convidados/impressao";
import { chaveConvidado, separarDuplicados } from "@/lib/convidados/duplicados";

const c = (grupo: string, quantidade: number, status: ConvidadoParaCalculo["status"] = "PENDENTE"): ConvidadoParaCalculo => ({ grupo, quantidade, status });

describe("custo por pessoa", () => {
  it("mockup: R$ 104.900 ÷ 180 pessoas = R$ 582,78 (R$ 583 na tela)", () => {
    const r = resumirConvidados([c("Amigos do casal", 120, "CONFIRMADO"), c("Família", 60)], "104900");
    expect(r.pessoas).toBe(180);
    expect(r.custoPorPessoa?.toFixed(2)).toBe("582.78");
    expect(r.custoPorPessoa?.toDecimalPlaces(0).toFixed(0)).toBe("583");
  });

  it("DOIS valores: principal por pendentes + confirmados (RECUSADOS fora) e secundário só por CONFIRMADOS", () => {
    const r = resumirConvidados([c("A", 100, "CONFIRMADO"), c("B", 60, "PENDENTE"), c("C", 40, "RECUSADO")], "100000");
    expect(r).toMatchObject({ pessoas: 160, confirmados: 100, pendentes: 60, recusados: 40, convites: 3 });
    expect(r.custoPorPessoa?.toFixed(2)).toBe("625.00"); // 100.000 ÷ 160 (não ÷ 200)
    expect(r.custoPorConfirmado?.toFixed(2)).toBe("1000.00");
  });

  it("conta PESSOAS (quantidade), não linhas: 'Família Silva' com 4 vale 4", () => {
    const r = resumirConvidados([c("Pais da noiva", 4, "CONFIRMADO"), c("Pais da noiva", 1)], "1000");
    expect(r).toMatchObject({ convites: 2, pessoas: 5, confirmados: 4 });
    expect(r.custoPorPessoa?.toFixed(2)).toBe("200.00");
  });

  it("0 pessoas → null (sem divisão por zero); 0 confirmados → só o secundário é null", () => {
    const vazio = resumirConvidados([], "50000");
    expect(vazio).toMatchObject({ pessoas: 0, custoPorPessoa: null, custoPorConfirmado: null, grupos: [] });
    const semConfirmados = resumirConvidados([c("A", 10)], "50000");
    expect(semConfirmados.custoPorPessoa?.toFixed(2)).toBe("5000.00");
    expect(semConfirmados.custoPorConfirmado).toBeNull();
    expect(dividir("10", 0)).toBeNull();
  });

  it("sem contratos (custo 0) → R$ 0 por pessoa, não erro", () => {
    expect(resumirConvidados([c("A", 3)], "0").custoPorPessoa?.toFixed(2)).toBe("0.00");
  });

  it("dinheiro em Decimal: centavos arredondados meio para cima, sem erro de ponto flutuante", () => {
    expect(resumirConvidados([c("A", 3)], "100").custoPorPessoa?.toFixed(2)).toBe("33.33");
    expect(resumirConvidados([c("A", 3)], "200").custoPorPessoa?.toFixed(2)).toBe("66.67");
    expect(resumirConvidados([c("A", 2)], "0.03").custoPorPessoa?.toFixed(2)).toBe("0.02"); // 0,015 → 0,02
    expect(resumirConvidados([c("A", 1)], "0.3").custoTotal).toBeInstanceOf(Decimal);
  });
});

describe("custo por grupo", () => {
  const r = resumirConvidados(
    [c("Amigos do casal", 50, "CONFIRMADO"), c("Pais da noiva", 45), c("Trabalho", 15), c("Família", 30), c("Pais do noivo", 40)],
    "104900",
  );

  it("valor = custo por pessoa × pessoas do grupo (precisão cheia, arredondado só no fim)", () => {
    const amigos = r.grupos.find((g) => g.grupo === "Amigos do casal")!;
    expect(amigos.pessoas).toBe(50);
    expect(amigos.valor?.toFixed(2)).toBe(new Decimal("104900").times(50).div(180).toDecimalPlaces(2).toFixed(2)); // 29138.89
    expect(amigos.valor?.toFixed(2)).toBe("29138.89");
  });

  it("grupos do maior para o menor; barra proporcional ao maior grupo", () => {
    expect(r.grupos.map((g) => [g.grupo, g.pessoas, g.proporcao])).toEqual([
      ["Amigos do casal", 50, 1],
      ["Pais da noiva", 45, 0.9],
      ["Pais do noivo", 40, 0.8],
      ["Família", 30, 0.6],
      ["Trabalho", 15, 0.3],
    ]);
  });

  it("a soma dos grupos fecha com o custo total (diferença máxima de 1 centavo por grupo)", () => {
    const soma = r.grupos.reduce((s, g) => s.plus(g.valor!), new Decimal(0));
    expect(soma.minus("104900").abs().lte(new Decimal("0.01").times(r.grupos.length))).toBe(true);
  });

  it("mesmo grupo escrito diferente ('Família', ' familia ') conta junto, com o 1º nome escrito", () => {
    const g = resumirConvidados([c("Família", 2), c(" familia ", 3), c("FAMÍLIA", 1)], "600").grupos;
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ grupo: "Família", pessoas: 6 });
    expect(g[0].valor?.toFixed(2)).toBe("600.00");
  });

  it("confirmados por grupo; recusados não contam nas pessoas do grupo", () => {
    const g = resumirConvidados([c("A", 3, "CONFIRMADO"), c("A", 2, "RECUSADO")], "0").grupos[0];
    expect(g).toMatchObject({ pessoas: 3, confirmados: 3 });
  });

  it("RECUSADOS fora do custo do grupo: o valor se divide só entre pendentes + confirmados", () => {
    const r = resumirConvidados([c("Amigos", 6, "CONFIRMADO"), c("Família", 4), c("Família", 10, "RECUSADO"), c("Trabalho", 5, "RECUSADO")], "1000");
    expect(r.pessoas).toBe(10);
    expect(r.grupos.map((g) => [g.grupo, g.pessoas, g.valor?.toFixed(2)])).toEqual([
      ["Amigos", 6, "600.00"],
      ["Família", 4, "400.00"],
    ]); // "Trabalho" (só recusados) não aparece
  });

  it("todos recusaram → 0 pessoas previstas: custo por pessoa null, sem grupos", () => {
    const r = resumirConvidados([c("A", 5, "RECUSADO")], "1000");
    expect(r).toMatchObject({ pessoas: 0, recusados: 5, custoPorPessoa: null, custoPorConfirmado: null, grupos: [] });
  });
});

describe("CSV — leitor (sem biblioteca)", () => {
  it("detecta vírgula, ponto e vírgula (Excel em português) e tab pelo cabeçalho", () => {
    expect(detectarSeparador("nome,grupo\nA,B")).toBe(",");
    expect(detectarSeparador("nome;grupo;quantidade\nA;B,C;1")).toBe(";");
    expect(detectarSeparador("nome\tgrupo\n")).toBe("\t");
    expect(detectarSeparador('"a;b",c\n')).toBe(","); // ; dentro de aspas não conta
    expect(detectarSeparador("nome\n")).toBe(",");
  });

  it("aspas: separador, quebra de linha e aspas duplicadas dentro do campo", () => {
    const r = lerCsv('nome,grupo\n"Silva, Família","Pais ""da"" noiva"\n"Linha\ncom quebra",X\n');
    expect(r.map((x) => x.celulas)).toEqual([
      ["nome", "grupo"],
      ["Silva, Família", 'Pais "da" noiva'],
      ["Linha\ncom quebra", "X"],
    ]);
    expect(r.map((x) => x.linha)).toEqual([1, 2, 3]); // nº da linha onde cada registro começa
  });

  it("CRLF, CR sozinho, BOM do UTF-8 e última linha sem quebra", () => {
    expect(lerCsv("﻿nome,grupo\r\nA,B\rC,D").map((x) => x.celulas)).toEqual([["nome", "grupo"], ["A", "B"], ["C", "D"]]);
  });

  it("linha depois de um campo com quebra de linha recebe o número certo", () => {
    const r = lerCsv('nome,grupo\n"a\r\nb",X\nC,D\n');
    expect(r.map((x) => x.linha)).toEqual([1, 2, 4]);
  });
});

describe("CSV — importação de convidados", () => {
  it("colunas nome, grupo, quantidade, status (status opcional → PENDENTE; quantidade vazia → 1)", () => {
    const r = interpretarCsvConvidados("nome;grupo;quantidade;status\nFamília Silva;Pais da noiva;4;Confirmado\nJoão & Marina;Amigos;2;\nTio Carlos;Pais do noivo;;recusada\n");
    expect(r).toEqual({
      ok: true,
      vazias: 0,
      ignoradas: [],
      convidados: [
        { linha: 2, dados: { nome: "Família Silva", grupo: "Pais da noiva", quantidade: 4, status: "CONFIRMADO", mesa: null, observacao: null, presente: false } },
        { linha: 3, dados: { nome: "João & Marina", grupo: "Amigos", quantidade: 2, status: "PENDENTE", mesa: null, observacao: null, presente: false } },
        { linha: 4, dados: { nome: "Tio Carlos", grupo: "Pais do noivo", quantidade: 1, status: "RECUSADO", mesa: null, observacao: null, presente: false } },
      ],
    });
  });

  it("sem as colunas quantidade e status: tudo 1 pessoa e PENDENTE; colunas em qualquer ordem e com acento/maiúscula", () => {
    const r = interpretarCsvConvidados("Grupo,NOME\nAmigos,Ana\n");
    expect(r).toMatchObject({ ok: true, convidados: [{ linha: 2, dados: { nome: "Ana", grupo: "Amigos", quantidade: 1, status: "PENDENTE" } }] });
  });

  it("ignora linhas vazias (sem contar como erro) e IGNORA as inválidas, dizendo a linha e o motivo", () => {
    const csv = ["nome,grupo,quantidade,status", "Ana,Amigos,2,", "", " , , ", ",Amigos,1,", "Bia,,1,", "Caio,Amigos,zero,", "Duda,Amigos,0,", "Eva,Amigos,99,", "Fabi,Amigos,1,talvez", "Gil,Amigos,3,confirmado", ""].join("\n");
    const r = interpretarCsvConvidados(csv);
    if (!r.ok) throw new Error(r.erro);
    expect(r.convidados.map((x) => [x.linha, x.dados.nome])).toEqual([[2, "Ana"], [11, "Gil"]]);
    expect(r.vazias).toBe(2);
    expect(r.ignoradas.map((x) => x.linha)).toEqual([5, 6, 7, 8, 9, 10]);
    expect(r.ignoradas[0].motivo).toMatch(/nome/);
    expect(r.ignoradas[1].motivo).toMatch(/grupo/);
    expect(r.ignoradas[2].motivo).toMatch(/quantidade/);
    expect(r.ignoradas[5].motivo).toMatch(/talvez/);
  });

  it("arquivo vazio, sem cabeçalho ou acima do limite → erro claro (nada importado)", () => {
    expect(interpretarCsvConvidados("")).toEqual({ ok: false, erro: "O arquivo está vazio." });
    expect(interpretarCsvConvidados("\n\n  \n")).toMatchObject({ ok: false });
    expect(interpretarCsvConvidados("Ana,Amigos\nBia,Amigos")).toMatchObject({ ok: false, erro: expect.stringMatching(/cabeçalho/) });
    const grande = ["nome,grupo", ...Array.from({ length: MAX_LINHAS_CSV + 1 }, (_, i) => `P${i},G`)].join("\n");
    expect(interpretarCsvConvidados(grande)).toMatchObject({ ok: false, erro: expect.stringMatching(/Máximo/) });
  });

  it("o CSV nunca escolhe o casamento: não existe coluna casamentoId (ela é ignorada)", () => {
    const r = interpretarCsvConvidados("nome,grupo,casamentoId\nAna,Amigos,OUTRO\n");
    expect(r.ok && r.convidados[0].dados).toEqual({ nome: "Ana", grupo: "Amigos", quantidade: 1, status: "PENDENTE", mesa: null, observacao: null, presente: false });
    expect(r.ok && "casamentoId" in r.convidados[0].dados).toBe(false);
  });

  it("espaços sobrando são limpos; texto com HTML entra como texto (o React escapa na tela)", () => {
    const r = interpretarCsvConvidados('nome,grupo\n"  Ana   Maria ","<b>Amigos</b>"\n');
    expect(r.ok && r.convidados[0].dados).toMatchObject({ nome: "Ana Maria", grupo: "<b>Amigos</b>" });
  });
});

describe("formulário e status", () => {
  const base = { nome: "Ana", grupo: "Amigos", quantidade: "2", status: "CONFIRMADO", mesa: " 12 ", observacao: "", presente: true };

  it("aceita e normaliza; mesa/observação vazias viram null", () => {
    expect(interpretarConvidadoForm(base)).toEqual({
      ok: true,
      dados: { nome: "Ana", grupo: "Amigos", quantidade: 2, status: "CONFIRMADO", mesa: "12", observacao: null, presente: true },
    });
  });

  it("recusa nome/grupo vazios, quantidade fora de 1–50, status inventado e textos longos", () => {
    const erros = (v: Partial<typeof base>) => {
      const r = interpretarConvidadoForm({ ...base, ...v });
      return r.ok ? {} : r.erros;
    };
    expect(erros({ nome: " " })).toHaveProperty("nome");
    expect(erros({ grupo: "" })).toHaveProperty("grupo");
    expect(erros({ quantidade: "0" })).toHaveProperty("quantidade");
    expect(erros({ quantidade: "2.5" })).toHaveProperty("quantidade");
    expect(erros({ quantidade: String(LIMITES.quantidadeMax + 1) })).toHaveProperty("quantidade");
    expect(erros({ status: "TALVEZ" })).toHaveProperty("status");
    expect(erros({ nome: "x".repeat(LIMITES.nome + 1) })).toHaveProperty("nome");
    expect(erros({ observacao: "x".repeat(LIMITES.observacao + 1) })).toHaveProperty("observacao");
    expect(interpretarConvidadoForm(null)).toMatchObject({ ok: false });
  });

  it("quantidade vazia → 1 (o padrão)", () => {
    expect(interpretarQuantidade("")).toBe(1);
    expect(interpretarQuantidade(" 7 ")).toBe(7);
    expect(interpretarQuantidade("-1")).toBeNull();
  });

  it("status escrito à mão na planilha", () => {
    expect(["", "pendente", " Confirmado ", "CONFIRMADA", "recusado", "Recusada"].map(interpretarStatus)).toEqual([
      "PENDENTE", "PENDENTE", "CONFIRMADO", "CONFIRMADO", "RECUSADO", "RECUSADO",
    ]);
    expect(interpretarStatus("sim")).toBeNull();
  });

  it("lê o FormData (checkbox 'presente' marcado = 'on')", () => {
    const fd = new FormData();
    fd.set("nome", "Ana");
    fd.set("presente", "on");
    expect(lerFormConvidado(fd)).toEqual({ nome: "Ana", grupo: "", quantidade: "", status: "", mesa: "", observacao: "", presente: true });
  });
});

describe("lista para impressão", () => {
  const p = (nome: string, grupo: string, status: ConvidadoImpressao["status"] = "CONFIRMADO", quantidade = 1): ConvidadoImpressao => ({
    id: nome, nome, grupo, quantidade, status, mesa: null, presente: false, observacao: null,
  });

  it("agrupa por grupo (A→Z), nomes A→Z, soma pessoas e deixa os RECUSADOS de fora", () => {
    const g = agruparParaImpressao([p("Zeca", "Trabalho"), p("Ana", "Amigos", "PENDENTE", 2), p("Bia", "amigos"), p("Caio", "Amigos", "RECUSADO", 3), p("Ébano", "Trabalho")]);
    expect(g.map((x) => [x.grupo, x.pessoas, x.convidados.map((c) => c.nome)])).toEqual([
      ["Amigos", 3, ["Ana", "Bia"]],
      ["Trabalho", 2, ["Ébano", "Zeca"]],
    ]);
  });

  it("só recusados → lista vazia", () => {
    expect(agruparParaImpressao([p("A", "X", "RECUSADO")])).toEqual([]);
  });
});

describe("CSV — duplicados (nome + grupo)", () => {
  const csv = (linhas: string[]) => {
    const r = interpretarCsvConvidados(["nome;grupo;quantidade", ...linhas].join("\n"));
    if (!r.ok) throw new Error(r.erro);
    return r.convidados;
  };

  it("mesma pessoa no mesmo grupo = duplicado, sem diferenciar maiúsculas, acentos e espaços", () => {
    expect(chaveConvidado("João  Silva", "Família")).toBe(chaveConvidado(" joao silva ", "FAMILIA"));
    expect(chaveConvidado("João", "Família")).not.toBe(chaveConvidado("João", "Trabalho")); // grupo diferente = outra pessoa
  });

  it("repetido dentro do arquivo: fica a 1ª ocorrência; as outras vão para o resumo", () => {
    const { novas, duplicados } = separarDuplicados(csv(["Ana;Amigos;2", "Bia;Amigos;1", "ANA;amigos;3", "Ana;Trabalho;1"]), []);
    expect(novas.map((e) => [e.linha, e.dados.nome, e.dados.grupo, e.dados.quantidade])).toEqual([
      [2, "Ana", "Amigos", 2],
      [3, "Bia", "Amigos", 1],
      [5, "Ana", "Trabalho", 1],
    ]);
    expect(duplicados).toEqual([{ linha: 4, nome: "ANA", grupo: "amigos", motivo: "repetido-no-arquivo" }]);
  });

  it("já na lista do casamento: não entra de novo (importar o mesmo arquivo 2x não duplica)", () => {
    const entradas = csv(["Ana;Amigos;2", "Bia;Amigos;1"]);
    const { novas, duplicados } = separarDuplicados(entradas, [{ nome: "Ana", grupo: "Amigos" }, { nome: "Bia", grupo: "Amigos" }]);
    expect(novas).toEqual([]);
    expect(duplicados.map((d) => [d.linha, d.motivo])).toEqual([[2, "ja-na-lista"], [3, "ja-na-lista"]]);
  });
});
