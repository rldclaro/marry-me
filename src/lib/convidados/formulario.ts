// Validação de um convidado: a MESMA regra serve para o formulário da tela e para cada linha do CSV.
import { z } from "zod";
import { ehStatusConvidado, type StatusConvidado } from "./status.ts";

export const LIMITES = { nome: 100, grupo: 60, mesa: 30, observacao: 300, quantidadeMax: 50 } as const;

export type DadosConvidado = {
  nome: string;
  grupo: string;
  quantidade: number;
  status: StatusConvidado;
  mesa: string | null;
  observacao: string | null;
  presente: boolean;
};

export type CampoConvidado = "nome" | "grupo" | "quantidade" | "status" | "mesa" | "observacao";

export type ConvidadoFormValores = {
  nome: string;
  grupo: string;
  quantidade: string;
  status: string;
  mesa: string;
  observacao: string;
  presente: boolean;
};

export type ResultadoConvidadoForm =
  | { ok: true; dados: DadosConvidado }
  | { ok: false; erros: Partial<Record<CampoConvidado, string>> };

const texto = z.string().default("");
const formato = z.object({
  nome: texto,
  grupo: texto,
  quantidade: texto,
  status: texto,
  mesa: texto,
  observacao: texto,
  presente: z.boolean().default(false),
});

const limpar = (s: string) => s.trim().replace(/\s+/g, " ");

/** Quantidade: inteiro de 1 a 50. Vazio → 1 (o padrão). */
export function interpretarQuantidade(s: string): number | null {
  const t = s.trim();
  if (t === "") return 1;
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= LIMITES.quantidadeMax ? n : null;
}

export function interpretarConvidadoForm(entrada: unknown): ResultadoConvidadoForm {
  const parsed = formato.safeParse(entrada);
  if (!parsed.success) return { ok: false, erros: { nome: "Formulário inválido." } };
  const v = parsed.data;
  const erros: Partial<Record<CampoConvidado, string>> = {};

  const nome = limpar(v.nome);
  if (!nome) erros.nome = "Informe o nome.";
  else if (nome.length > LIMITES.nome) erros.nome = `Máximo de ${LIMITES.nome} caracteres.`;

  const grupo = limpar(v.grupo);
  if (!grupo) erros.grupo = "Informe o grupo.";
  else if (grupo.length > LIMITES.grupo) erros.grupo = `Máximo de ${LIMITES.grupo} caracteres.`;

  const quantidade = interpretarQuantidade(v.quantidade);
  if (quantidade === null) erros.quantidade = `Use um número inteiro de 1 a ${LIMITES.quantidadeMax}.`;

  const status = v.status.trim() === "" ? "PENDENTE" : v.status;
  if (!ehStatusConvidado(status)) erros.status = "Status inválido.";

  const mesa = limpar(v.mesa);
  if (mesa.length > LIMITES.mesa) erros.mesa = `Máximo de ${LIMITES.mesa} caracteres.`;

  const observacao = v.observacao.trim();
  if (observacao.length > LIMITES.observacao) erros.observacao = `Máximo de ${LIMITES.observacao} caracteres.`;

  if (Object.keys(erros).length > 0 || quantidade === null || !ehStatusConvidado(status)) return { ok: false, erros };
  return {
    ok: true,
    dados: { nome, grupo, quantidade, status, mesa: mesa || null, observacao: observacao || null, presente: v.presente },
  };
}

/** Lê o FormData (server action) no formato do interpretador. */
export function lerFormConvidado(fd: FormData): ConvidadoFormValores {
  const txt = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v : "";
  };
  return {
    nome: txt("nome"),
    grupo: txt("grupo"),
    quantidade: txt("quantidade"),
    status: txt("status"),
    mesa: txt("mesa"),
    observacao: txt("observacao"),
    presente: fd.get("presente") === "on",
  };
}
