// Necessidades (puro): status DERIVADO dos inclusos, progresso e filtros da tela.
import { CATEGORIAS, type CategoriaContrato } from "../contratos/categorias.ts";

export type StatusNecessidade = "ABERTO" | "COBERTO";

export type NecessidadeComInclusos = {
  id: string;
  nome: string;
  categoria: CategoriaContrato | null;
  inclusos: ReadonlyArray<{ contrato: { id: string; fornecedor: string } }>;
};

export type NecessidadeItem = {
  id: string;
  nome: string;
  categoria: CategoriaContrato | null;
  status: StatusNecessidade;
  /** Fornecedores que incluem esta necessidade (sem repetir), na ordem em que aparecem. */
  fornecedores: { id: string; fornecedor: string }[];
};

/** Regra única: COBERTO ⇔ existe pelo menos um item incluso vinculado. */
export function statusDerivado(n: { inclusos: ReadonlyArray<unknown> }): StatusNecessidade {
  return n.inclusos.length > 0 ? "COBERTO" : "ABERTO";
}

const ordemCategoria = (c: CategoriaContrato | null) => (c ? CATEGORIAS.indexOf(c) : CATEGORIAS.length);

/** Prepara para a tela: status derivado, fornecedores sem repetição, ordem por categoria e nome. */
export function prepararNecessidades(lista: ReadonlyArray<NecessidadeComInclusos>): NecessidadeItem[] {
  return lista
    .map((n) => {
      const vistos = new Map<string, { id: string; fornecedor: string }>();
      for (const i of n.inclusos) if (!vistos.has(i.contrato.id)) vistos.set(i.contrato.id, { id: i.contrato.id, fornecedor: i.contrato.fornecedor });
      return { id: n.id, nome: n.nome, categoria: n.categoria, status: statusDerivado(n), fornecedores: [...vistos.values()] };
    })
    .sort((a, b) => ordemCategoria(a.categoria) - ordemCategoria(b.categoria) || a.nome.localeCompare(b.nome, "pt-BR"));
}

export type ProgressoNecessidades = { total: number; cobertas: number; abertas: number; percentual: number };

/** Percentual arredondado PARA BAIXO: 100% só com tudo coberto. */
export function calcularProgressoNecessidades(lista: ReadonlyArray<{ status: StatusNecessidade }>): ProgressoNecessidades {
  const total = lista.length;
  const cobertas = lista.filter((n) => n.status === "COBERTO").length;
  return { total, cobertas, abertas: total - cobertas, percentual: total === 0 ? 0 : Math.floor((cobertas * 100) / total) };
}

export type FiltroNecessidades = "todas" | "abertas" | "cobertas";

/** Seções "Em aberto" e "Cobertas" conforme o filtro (seção que o filtro esconde vem null). */
export function secoes(lista: ReadonlyArray<NecessidadeItem>, filtro: FiltroNecessidades) {
  const abertas = lista.filter((n) => n.status === "ABERTO");
  const cobertas = lista.filter((n) => n.status === "COBERTO");
  return {
    abertas: filtro === "cobertas" ? null : abertas,
    cobertas: filtro === "abertas" ? null : cobertas,
  };
}
