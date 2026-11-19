// Interpretação do formulário de contrato (texto dos inputs → dados do domínio + erros por campo).
// Usado no navegador (validação/prévia) e no servidor (validação que vale).
import Decimal from "decimal.js";
import { z } from "zod";
import { parseDinheiro } from "../dinheiro.ts";
import { CATEGORIAS, type CategoriaContrato } from "./categorias.ts";
import { termosDoContrato, validarTermos, type TermosContrato } from "./parcelas.ts";
import { dinheiroParaInput } from "../dinheiro.ts";

/** Valores crus do formulário — tudo texto, como vem dos inputs. */
export interface ContratoFormValores {
  fornecedor: string;
  categoria: string;
  valorTotal: string;
  entrada: string;
  numeroParcelas: string;
  primeiroVencimento: string;
  diaVencimento: string;
}

export type CampoForm = keyof ContratoFormValores;

export interface DadosContrato {
  fornecedor: string;
  categoria: CategoriaContrato;
  termos: TermosContrato;
}

export type ResultadoForm =
  | { ok: true; dados: DadosContrato }
  | { ok: false; erros: Partial<Record<CampoForm, string>> };

const texto = z.string().default("");
const formatoSchema = z.object({
  fornecedor: texto,
  categoria: texto,
  valorTotal: texto,
  entrada: texto,
  numeroParcelas: texto,
  primeiroVencimento: texto,
  diaVencimento: texto,
});

const NAO_NUMERO = new Decimal(NaN);

export const VALORES_INICIAIS: ContratoFormValores = {
  fornecedor: "",
  categoria: "",
  valorTotal: "",
  entrada: "0",
  numeroParcelas: "1",
  primeiroVencimento: "",
  diaVencimento: "",
};

/** Preenche o formulário de edição a partir do contrato salvo. */
export function valoresDoContrato(c: Parameters<typeof termosDoContrato>[0] & { fornecedor: string; categoria: string }): ContratoFormValores {
  const t = termosDoContrato(c);
  return {
    fornecedor: c.fornecedor,
    categoria: c.categoria,
    valorTotal: dinheiroParaInput(t.valorTotal),
    entrada: dinheiroParaInput(t.entrada),
    numeroParcelas: String(t.numeroParcelas),
    primeiroVencimento: t.primeiroVencimento ?? "",
    diaVencimento: t.diaVencimento === null ? "" : String(t.diaVencimento),
  };
}

export function interpretarContratoForm(entrada: unknown): ResultadoForm {
  const parsed = formatoSchema.safeParse(entrada);
  if (!parsed.success) return { ok: false, erros: { fornecedor: "Formulário inválido." } };
  const v = parsed.data;
  const erros: Partial<Record<CampoForm, string>> = {};

  const fornecedor = v.fornecedor.trim();
  if (!fornecedor) erros.fornecedor = "Informe o fornecedor.";
  else if (fornecedor.length > 120) erros.fornecedor = "Nome muito longo (máx. 120).";

  if (!(CATEGORIAS as readonly string[]).includes(v.categoria)) erros.categoria = "Escolha uma categoria.";

  const valorTotal = parseDinheiro(v.valorTotal);
  if (!valorTotal) erros.valorTotal = v.valorTotal.trim() ? "Valor inválido. Ex.: 22.000,00" : "Informe o valor total.";

  const entradaTxt = v.entrada.trim() || "0";
  const entradaValor = parseDinheiro(entradaTxt);
  if (!entradaValor) erros.entrada = "Valor inválido. Ex.: 5.000,00";

  const nTxt = v.numeroParcelas.trim();
  const numeroParcelas = /^\d+$/.test(nTxt) ? Number(nTxt) : NaN;
  if (Number.isNaN(numeroParcelas)) erros.numeroParcelas = "Informe o número de parcelas.";

  const diaTxt = v.diaVencimento.trim();
  const diaVencimento = diaTxt === "" ? null : /^\d+$/.test(diaTxt) ? Number(diaTxt) : NaN;

  const termos: TermosContrato = {
    valorTotal: valorTotal ?? NAO_NUMERO,
    entrada: entradaValor ?? NAO_NUMERO,
    numeroParcelas,
    primeiroVencimento: v.primeiroVencimento.trim() || null,
    diaVencimento,
  };

  // Regras financeiras do service (não sobrescreve erros de formato já encontrados).
  for (const [campo, msg] of Object.entries(validarTermos(termos)) as [CampoForm, string][]) {
    erros[campo] ??= msg;
  }

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return { ok: true, dados: { fornecedor, categoria: v.categoria as CategoriaContrato, termos } };
}
