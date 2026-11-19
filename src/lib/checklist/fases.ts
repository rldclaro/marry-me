// Fases do checklist — espelham o enum FaseChecklist do Prisma (o teste do schema garante).
// Definidas aqui para poderem ser usadas no navegador sem importar o Prisma.
import { civilParaDate, dateParaCivil, diaDoMes, somarMesesNoDia, type DataCivil } from "../datas.ts";

export const FASES = [
  "DOZE_MESES", "DEZ_MESES", "OITO_MESES", "SEIS_MESES", "QUATRO_MESES", "DOIS_MESES", "UM_MES", "NA_SEMANA",
] as const;

export type Fase = (typeof FASES)[number];

type Inicio = { meses: number } | { dias: number };

/**
 * - titulo: cabeçalho do grupo ("12 meses antes")
 * - chip: rótulo curto do filtro ("12 meses")
 * - inicio: quando a fase começa, contando para trás a partir da data do casamento
 */
export const INFO_FASE: Record<Fase, { titulo: string; chip: string; inicio: Inicio }> = {
  DOZE_MESES: { titulo: "12 meses antes", chip: "12 meses", inicio: { meses: 12 } },
  DEZ_MESES: { titulo: "10 meses antes", chip: "10 meses", inicio: { meses: 10 } },
  OITO_MESES: { titulo: "8 meses antes", chip: "8 meses", inicio: { meses: 8 } },
  SEIS_MESES: { titulo: "6 meses antes", chip: "6 meses", inicio: { meses: 6 } },
  QUATRO_MESES: { titulo: "4 meses antes", chip: "4 meses", inicio: { meses: 4 } },
  DOIS_MESES: { titulo: "2 meses antes", chip: "2 meses", inicio: { meses: 2 } },
  UM_MES: { titulo: "1 mês antes", chip: "1 mês", inicio: { meses: 1 } },
  NA_SEMANA: { titulo: "Na semana do casamento", chip: "Na semana", inicio: { dias: 7 } },
};

export function ehFase(v: unknown): v is Fase {
  return typeof v === "string" && (FASES as readonly string[]).includes(v);
}

/** Data em que a fase começa (ex.: casamento em 10/10/2027 → "10 meses" começa em 10/12/2026). */
export function inicioDaFase(fase: Fase, dataCasamento: DataCivil): DataCivil {
  const ini = INFO_FASE[fase].inicio;
  if ("meses" in ini) return somarMesesNoDia(dataCasamento, -ini.meses, diaDoMes(dataCasamento));
  return dateParaCivil(new Date(civilParaDate(dataCasamento).getTime() - ini.dias * 86_400_000));
}

/**
 * Fase em que o casal está "agora" (chip destacado no filtro).
 * É a última fase que já começou; mais de 12 meses antes, ainda é a de 12 meses.
 * Sem data definida ou depois do casamento → null (nenhuma fase destacada).
 */
export function faseAtual(dataCasamento: DataCivil | null, hoje: DataCivil): Fase | null {
  if (!dataCasamento || hoje > dataCasamento) return null;
  let atual: Fase = FASES[0];
  for (const f of FASES) if (inicioDaFase(f, dataCasamento) <= hoje) atual = f;
  return atual;
}
