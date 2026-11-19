// Status (RSVP) do convidado — espelha o enum StatusConvidado do Prisma (o teste do schema garante).
export const STATUS_CONVIDADO = ["PENDENTE", "CONFIRMADO", "RECUSADO"] as const;

export type StatusConvidado = (typeof STATUS_CONVIDADO)[number];

/** Rótulo e cores do selo (tokens de status fixos; "recusado" é neutro: não é um erro). */
export const INFO_STATUS: Record<StatusConvidado, { rotulo: string; selo: string }> = {
  PENDENTE: { rotulo: "Pendente", selo: "bg-avencer-suave text-avencer" },
  CONFIRMADO: { rotulo: "Confirmado", selo: "bg-pago-suave text-pago" },
  RECUSADO: { rotulo: "Recusado", selo: "bg-chip text-texto-2" },
};

export function ehStatusConvidado(v: unknown): v is StatusConvidado {
  return typeof v === "string" && (STATUS_CONVIDADO as readonly string[]).includes(v);
}

/** Minúsculas, sem acento e sem espaços nas pontas: "Confirmado " → "confirmado". */
export function normalizarTexto(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}

const SINONIMOS: Record<string, StatusConvidado> = {
  pendente: "PENDENTE",
  confirmado: "CONFIRMADO",
  confirmada: "CONFIRMADO",
  recusado: "RECUSADO",
  recusada: "RECUSADO",
};

/** Lê o status escrito numa planilha ("Confirmado", "CONFIRMADA", "pendente"…). Vazio → PENDENTE; desconhecido → null. */
export function interpretarStatus(texto: string): StatusConvidado | null {
  const n = normalizarTexto(texto);
  if (n === "") return "PENDENTE";
  return SINONIMOS[n] ?? null;
}
