// Formulário de tarefa (criar/editar): título + fase.
import { z } from "zod";
import { ehFase, type Fase } from "./fases.ts";

export const TITULO_MAX = 120;

export type DadosTarefa = { titulo: string; fase: Fase };
export type CampoTarefa = "titulo" | "fase";
export type ResultadoTarefaForm =
  | { ok: true; dados: DadosTarefa }
  | { ok: false; erros: Partial<Record<CampoTarefa, string>> };

const formato = z.object({ titulo: z.string().default(""), fase: z.string().default("") });

export function interpretarTarefaForm(entrada: unknown): ResultadoTarefaForm {
  const parsed = formato.safeParse(entrada);
  if (!parsed.success) return { ok: false, erros: { titulo: "Formulário inválido." } };
  const erros: Partial<Record<CampoTarefa, string>> = {};

  const titulo = parsed.data.titulo.trim().replace(/\s+/g, " ");
  if (!titulo) erros.titulo = "Informe a tarefa.";
  else if (titulo.length > TITULO_MAX) erros.titulo = `Máximo de ${TITULO_MAX} caracteres.`;

  const fase = parsed.data.fase;
  if (!ehFase(fase)) erros.fase = "Escolha a fase.";

  if (erros.titulo || erros.fase || !ehFase(fase)) return { ok: false, erros };
  return { ok: true, dados: { titulo, fase } };
}

/** Lê o FormData (server action) no formato que o interpretador espera. */
export function lerFormTarefa(fd: FormData): { titulo: string; fase: string } {
  const txt = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v : "";
  };
  return { titulo: txt("titulo"), fase: txt("fase") };
}
