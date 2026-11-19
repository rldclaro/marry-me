// Datas CIVIS ("YYYY-MM-DD", sem hora) — o jeito seguro de lidar com vencimentos.
// "Hoje" é sempre calculado no fuso America/Sao_Paulo.
import { dataCivilSP } from "./casal.ts";

export type DataCivil = string; // "YYYY-MM-DD"

const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGOS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export function hojeSP(agora: Date = new Date()): DataCivil {
  return dataCivilSP(agora);
}

function partes(d: DataCivil): [number, number, number] {
  const [a, m, dia] = d.split("-").map(Number);
  return [a, m, dia];
}

export function ehDataCivil(s: unknown): s is DataCivil {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [a, m, d] = partes(s);
  const dt = new Date(Date.UTC(a, m - 1, d));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Para gravar em coluna DATE do Postgres (meia-noite UTC). */
export function civilParaDate(d: DataCivil): Date {
  return new Date(`${d}T00:00:00Z`);
}

/** Lê uma coluna DATE (Date à meia-noite UTC) como data civil. */
export function dateParaCivil(d: Date): DataCivil {
  return d.toISOString().slice(0, 10);
}

export function diasEntre(de: DataCivil, ate: DataCivil): number {
  return Math.round((civilParaDate(ate).getTime() - civilParaDate(de).getTime()) / 86_400_000);
}

export function ultimoDiaDoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

/** Mesma data `meses` à frente, no `dia` pedido (ou o último dia do mês, se não existir: 31 → 28/29/30). */
export function somarMesesNoDia(base: DataCivil, meses: number, dia: number): DataCivil {
  const [a, m] = partes(base);
  const total = a * 12 + (m - 1) + meses;
  const ano = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const d = Math.min(dia, ultimoDiaDoMes(ano, mes));
  return `${ano}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function diaDoMes(d: DataCivil): number {
  return partes(d)[2];
}

export function primeiroDiaDoMes(d: DataCivil): DataCivil {
  return `${d.slice(0, 7)}-01`;
}

/** "25 nov" */
export function formatarDiaMes(d: DataCivil): string {
  const [, m, dia] = partes(d);
  return `${dia} ${MESES_CURTOS[m - 1]}`;
}

/** { dia: "05", mes: "nov" } — para o "chip" de data. */
export function chipData(d: DataCivil): { dia: string; mes: string } {
  const [, m, dia] = partes(d);
  return { dia: String(dia).padStart(2, "0"), mes: MESES_CURTOS[m - 1] };
}

/** "Novembro 2026" */
export function formatarMesAno(d: DataCivil): string {
  const [a, m] = partes(d);
  return `${MESES_LONGOS[m - 1]} ${a}`;
}

/** "25/11/2026" */
export function formatarDataCurta(d: DataCivil): string {
  const [a, m, dia] = partes(d);
  return `${String(dia).padStart(2, "0")}/${String(m).padStart(2, "0")}/${a}`;
}
