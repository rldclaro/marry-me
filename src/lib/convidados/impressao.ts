// Lista para impressão (checagem no dia): agrupada por grupo, em ordem alfabética, SEM os recusados.
import { normalizarTexto, type StatusConvidado } from "./status.ts";

export type ConvidadoImpressao = {
  id: string;
  nome: string;
  grupo: string;
  quantidade: number;
  status: StatusConvidado;
  mesa: string | null;
  presente: boolean;
  observacao: string | null;
};

export type GrupoImpressao = { grupo: string; pessoas: number; convidados: ConvidadoImpressao[] };

const porNome = (a: string, b: string) => a.localeCompare(b, "pt-BR", { sensitivity: "base" });

export function agruparParaImpressao(lista: ReadonlyArray<ConvidadoImpressao>): GrupoImpressao[] {
  const grupos = new Map<string, GrupoImpressao>();
  for (const c of lista) {
    if (c.status === "RECUSADO") continue;
    const nome = c.grupo.trim().replace(/\s+/g, " ");
    const chave = normalizarTexto(nome);
    const g = grupos.get(chave) ?? { grupo: nome, pessoas: 0, convidados: [] };
    g.pessoas += c.quantidade;
    g.convidados.push(c);
    grupos.set(chave, g);
  }
  return [...grupos.values()]
    .map((g) => ({ ...g, convidados: [...g.convidados].sort((a, b) => porNome(a.nome, b.nome)) }))
    .sort((a, b) => porNome(a.grupo, b.grupo));
}
