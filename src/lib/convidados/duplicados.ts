// Duplicados na importação: mesmo NOME + GRUPO (sem diferenciar maiúsculas, acentos e espaços).
// Em vez de duplicar em silêncio, a linha repetida NÃO é gravada e aparece no resumo com o motivo.
// Assim, importar o mesmo arquivo de novo não muda nada.
import type { EntradaCsv } from "./csv.ts";
import { normalizarTexto } from "./status.ts";

export function chaveConvidado(nome: string, grupo: string): string {
  const n = (s: string) => normalizarTexto(s).replace(/\s+/g, " ");
  return `${n(nome)}\u0000${n(grupo)}`;
}

export type Duplicado = { linha: number; nome: string; grupo: string; motivo: "ja-na-lista" | "repetido-no-arquivo" };

export const MOTIVO_DUPLICADO: Record<Duplicado["motivo"], string> = {
  "ja-na-lista": "já está na lista",
  "repetido-no-arquivo": "repetido no arquivo",
};

/** Separa as entradas novas das duplicadas (contra a lista atual e dentro do próprio arquivo). */
export function separarDuplicados(
  entradas: ReadonlyArray<EntradaCsv>,
  existentes: ReadonlyArray<{ nome: string; grupo: string }>,
): { novas: EntradaCsv[]; duplicados: Duplicado[] } {
  const naLista = new Set(existentes.map((e) => chaveConvidado(e.nome, e.grupo)));
  const noArquivo = new Set<string>();
  const novas: EntradaCsv[] = [];
  const duplicados: Duplicado[] = [];
  for (const e of entradas) {
    const chave = chaveConvidado(e.dados.nome, e.dados.grupo);
    const base = { linha: e.linha, nome: e.dados.nome, grupo: e.dados.grupo };
    if (naLista.has(chave)) duplicados.push({ ...base, motivo: "ja-na-lista" });
    else if (noArquivo.has(chave)) duplicados.push({ ...base, motivo: "repetido-no-arquivo" });
    else {
      noArquivo.add(chave);
      novas.push(e);
    }
  }
  return { novas, duplicados };
}
