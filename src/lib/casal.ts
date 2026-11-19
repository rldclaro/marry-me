// Helpers de exibição do casal (nomes, iniciais, contagem regressiva). Puros e testáveis.
export const FUSO = "America/Sao_Paulo";

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? "";
}

function inicial(nome: string): string {
  return primeiroNome(nome).charAt(0).toLocaleUpperCase("pt-BR");
}

/** "BR" — avatar do card do casal. */
export function iniciaisCasal(nome1: string, nome2: string): string {
  return `${inicial(nome1)}${inicial(nome2)}`;
}

/** "B&R" — selo da marca. */
export function seloCasal(nome1: string, nome2: string): string {
  return `${inicial(nome1)}&${inicial(nome2)}`;
}

/** "Bárbara & Rildo" (primeiros nomes). */
export function nomeCasal(nome1: string, nome2: string): string {
  return `${primeiroNome(nome1)} & ${primeiroNome(nome2)}`;
}

/** Data civil "YYYY-MM-DD" de um instante, no fuso de São Paulo. */
export function dataCivilSP(instante: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" }).format(instante);
}

/**
 * Dias entre "hoje" (em São Paulo) e a data do casamento.
 * `dataCasamento` vem do Postgres como DATE → Date à meia-noite UTC; usamos só a parte da data.
 */
export function diasAteCasamento(dataCasamento: Date | null | undefined, agora: Date = new Date()): number | null {
  if (!dataCasamento) return null;
  const alvo = dataCasamento.toISOString().slice(0, 10);
  const hoje = dataCivilSP(agora);
  const ms = Date.parse(`${alvo}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function textoContagem(dias: number | null): string {
  if (dias === null) return "defina a data";
  if (dias > 1) return `faltam ${dias} dias`;
  if (dias === 1) return "falta 1 dia";
  if (dias === 0) return "é hoje!";
  return "casados! 💍";
}

/** "12 de junho de 2027" — data civil, sem deslocar pelo fuso. */
export function formatarDataLonga(data: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(data);
}
