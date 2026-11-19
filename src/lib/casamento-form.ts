// Formulário do casal (onboarding + Configurações): nomes, data e orçamento planejado.
import Decimal from "decimal.js";
import { z } from "zod";
import { MAX_DINHEIRO, dinheiroParaInput, parseDinheiro } from "./dinheiro.ts";
import { dateParaCivil, ehDataCivil, type DataCivil } from "./datas.ts";

export interface CasamentoFormValores {
  nomeNoivo1: string;
  nomeNoivo2: string;
  dataCasamento: string;
  orcamentoPlanejado: string;
}

export interface DadosCasamento {
  nomeNoivo1: string;
  nomeNoivo2: string;
  /** Opcional: dá para definir depois. */
  dataCasamento: DataCivil | null;
  /** Opcional: dá para definir depois. */
  orcamentoPlanejado: Decimal | null;
}

export type ResultadoCasamentoForm =
  | { ok: true; dados: DadosCasamento }
  | { ok: false; erros: Partial<Record<keyof CasamentoFormValores, string>> };

const texto = z.string().default("");
const formato = z.object({ nomeNoivo1: texto, nomeNoivo2: texto, dataCasamento: texto, orcamentoPlanejado: texto });

export const NOME_MAX = 60;

export function interpretarCasamentoForm(entrada: unknown): ResultadoCasamentoForm {
  const parsed = formato.safeParse(entrada);
  if (!parsed.success) return { ok: false, erros: { nomeNoivo1: "Formulário inválido." } };
  const v = parsed.data;
  const erros: Partial<Record<keyof CasamentoFormValores, string>> = {};

  const nome = (campo: "nomeNoivo1" | "nomeNoivo2") => {
    const n = v[campo].trim().replace(/\s+/g, " ");
    if (!n) erros[campo] = "Informe o nome.";
    else if (n.length > NOME_MAX) erros[campo] = `Máximo de ${NOME_MAX} caracteres.`;
    return n;
  };
  const nomeNoivo1 = nome("nomeNoivo1");
  const nomeNoivo2 = nome("nomeNoivo2");

  const dataTxt = v.dataCasamento.trim();
  let dataCasamento: DataCivil | null = null;
  if (dataTxt) {
    if (ehDataCivil(dataTxt)) dataCasamento = dataTxt;
    else erros.dataCasamento = "Data inválida.";
  }

  const orcTxt = v.orcamentoPlanejado.trim();
  let orcamentoPlanejado: Decimal | null = null;
  if (orcTxt) {
    const d = parseDinheiro(orcTxt);
    if (!d) erros.orcamentoPlanejado = "Valor inválido. Ex.: 90.000";
    else if (d.lte(0)) erros.orcamentoPlanejado = "O orçamento precisa ser maior que zero.";
    else if (d.gt(MAX_DINHEIRO)) erros.orcamentoPlanejado = "Valor alto demais.";
    else orcamentoPlanejado = d;
  }

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return { ok: true, dados: { nomeNoivo1, nomeNoivo2, dataCasamento, orcamentoPlanejado } };
}

/** Estado devolvido pelas actions do formulário do casal. */
export type EstadoCasamentoForm =
  | { erros?: Partial<Record<keyof CasamentoFormValores | "_form", string>>; valores?: CasamentoFormValores }
  | undefined;

export function lerFormCasamento(fd: FormData): CasamentoFormValores {
  const t = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v : "";
  };
  return { nomeNoivo1: t("nomeNoivo1"), nomeNoivo2: t("nomeNoivo2"), dataCasamento: t("dataCasamento"), orcamentoPlanejado: t("orcamentoPlanejado") };
}

export function valoresDoCasamento(c: {
  nomeNoivo1: string;
  nomeNoivo2: string;
  dataCasamento: Date | null;
  orcamentoPlanejado: { toString(): string } | null;
}): CasamentoFormValores {
  return {
    nomeNoivo1: c.nomeNoivo1,
    nomeNoivo2: c.nomeNoivo2,
    dataCasamento: c.dataCasamento ? dateParaCivil(c.dataCasamento) : "",
    orcamentoPlanejado: c.orcamentoPlanejado ? dinheiroParaInput(c.orcamentoPlanejado.toString()) : "",
  };
}
