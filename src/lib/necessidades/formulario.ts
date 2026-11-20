// Formulários: necessidade (nome + categoria opcional) e item incluso de um contrato.
import { z } from "zod";
import { ehCategoria, type CategoriaContrato } from "../contratos/categorias.ts";

export const LIMITES_NECESSIDADE = { nome: 60, descricao: 120, quantidadeMax: 9999 } as const;

const limpar = (s: string) => s.trim().replace(/\s+/g, " ");
const texto = z.string().default("");

/** "" → sem categoria; valor do enum → categoria; outro → inválido (undefined). */
function lerCategoria(s: string): CategoriaContrato | null | undefined {
  if (s.trim() === "") return null;
  return ehCategoria(s) ? s : undefined;
}

// ── Necessidade ────────────────────────────────────────────────────────────────────────
export type DadosNecessidade = { nome: string; categoria: CategoriaContrato | null };
export type CampoNecessidade = "nome" | "categoria";

export function interpretarNecessidadeForm(
  entrada: unknown,
): { ok: true; dados: DadosNecessidade } | { ok: false; erros: Partial<Record<CampoNecessidade, string>> } {
  const p = z.object({ nome: texto, categoria: texto }).safeParse(entrada);
  if (!p.success) return { ok: false, erros: { nome: "Formulário inválido." } };
  const erros: Partial<Record<CampoNecessidade, string>> = {};
  const nome = limpar(p.data.nome);
  if (!nome) erros.nome = "Informe a necessidade.";
  else if (nome.length > LIMITES_NECESSIDADE.nome) erros.nome = `Máximo de ${LIMITES_NECESSIDADE.nome} caracteres.`;
  const categoria = lerCategoria(p.data.categoria);
  if (categoria === undefined) erros.categoria = "Categoria inválida.";
  if (erros.nome || erros.categoria || categoria === undefined) return { ok: false, erros };
  return { ok: true, dados: { nome, categoria } };
}

// ── Item incluso ───────────────────────────────────────────────────────────────────────
export type DadosIncluso = {
  descricao: string;
  categoria: CategoriaContrato | null;
  quantidade: number | null;
  /** Necessidade que este item cobre (opcional). O servidor confere se é do MESMO casamento. */
  necessidadeId: string | null;
};
export type CampoIncluso = "descricao" | "categoria" | "quantidade" | "necessidadeId";

export function interpretarInclusoForm(
  entrada: unknown,
): { ok: true; dados: DadosIncluso } | { ok: false; erros: Partial<Record<CampoIncluso, string>> } {
  const p = z.object({ descricao: texto, categoria: texto, quantidade: texto, necessidadeId: texto }).safeParse(entrada);
  if (!p.success) return { ok: false, erros: { descricao: "Formulário inválido." } };
  const erros: Partial<Record<CampoIncluso, string>> = {};

  const descricao = limpar(p.data.descricao);
  if (!descricao) erros.descricao = "Descreva o que está incluso.";
  else if (descricao.length > LIMITES_NECESSIDADE.descricao) erros.descricao = `Máximo de ${LIMITES_NECESSIDADE.descricao} caracteres.`;

  const categoria = lerCategoria(p.data.categoria);
  if (categoria === undefined) erros.categoria = "Categoria inválida.";

  const qtdTxt = p.data.quantidade.trim();
  let quantidade: number | null = null;
  if (qtdTxt !== "") {
    const n = /^\d+$/.test(qtdTxt) ? Number(qtdTxt) : NaN;
    if (!(n >= 1 && n <= LIMITES_NECESSIDADE.quantidadeMax)) erros.quantidade = `Use um número inteiro de 1 a ${LIMITES_NECESSIDADE.quantidadeMax}.`;
    else quantidade = n;
  }

  const nec = p.data.necessidadeId.trim();
  if (nec.length > 64) erros.necessidadeId = "Necessidade inválida.";

  if (Object.keys(erros).length > 0 || categoria === undefined) return { ok: false, erros };
  return { ok: true, dados: { descricao, categoria, quantidade, necessidadeId: nec || null } };
}

/** Lê campos de texto do FormData (server action). */
export function lerCampos<K extends string>(fd: FormData, campos: readonly K[]): Record<K, string> {
  return Object.fromEntries(
    campos.map((k) => {
      const v = fd.get(k);
      return [k, typeof v === "string" ? v : ""];
    }),
  ) as Record<K, string>;
}
