// Aparência (modo claro/escuro) — preferência PESSOAL, por dispositivo (localStorage), nunca no banco.
// Diferente do accent (tema do casal, compartilhado e salvo no banco).
//
//   "sistema" → sem atributo no <html>: vale o prefers-color-scheme (padrão)
//   "claro"   → <html data-modo="claro">  força claro
//   "escuro"  → <html data-modo="escuro"> força escuro
// O CSS de src/app/tokens.css (gerado de src/lib/tokens.ts) reage a esse atributo.
export const MODOS_APARENCIA = ["claro", "escuro", "sistema"] as const;
export type ModoAparencia = (typeof MODOS_APARENCIA)[number];

export const CHAVE_APARENCIA = "mm-aparencia";
export const ATRIBUTO_MODO = "data-modo";
export const PADRAO_APARENCIA: ModoAparencia = "sistema";

export const ROTULOS_APARENCIA: Record<ModoAparencia, string> = {
  claro: "Claro",
  escuro: "Escuro",
  sistema: "Sistema",
};

export function ehModoAparencia(v: unknown): v is ModoAparencia {
  return typeof v === "string" && (MODOS_APARENCIA as readonly string[]).includes(v);
}

/** Lê a preferência salva (valor inválido ou ausente → "sistema"). */
export function lerAparencia(armazenamento: Pick<Storage, "getItem"> | null | undefined): ModoAparencia {
  try {
    const v = armazenamento?.getItem(CHAVE_APARENCIA);
    return ehModoAparencia(v) ? v : PADRAO_APARENCIA;
  } catch {
    return PADRAO_APARENCIA;
  }
}

/** Salva a preferência e aplica no <html> na hora (sem recarregar). */
export function aplicarAparencia(
  modo: ModoAparencia,
  raiz: Pick<Element, "setAttribute" | "removeAttribute">,
  armazenamento?: Pick<Storage, "setItem" | "removeItem"> | null,
): void {
  if (modo === "sistema") raiz.removeAttribute(ATRIBUTO_MODO);
  else raiz.setAttribute(ATRIBUTO_MODO, modo);
  try {
    if (modo === "sistema") armazenamento?.removeItem(CHAVE_APARENCIA);
    else armazenamento?.setItem(CHAVE_APARENCIA, modo);
  } catch {
    /* navegação privada sem storage: vale só nesta página */
  }
}

/** Roda no <head>, ANTES da primeira pintura: aplica a preferência salva (sem piscar o modo errado). */
export const SCRIPT_APARENCIA = `try{var m=localStorage.getItem(${JSON.stringify(CHAVE_APARENCIA)});if(m==="claro"||m==="escuro")document.documentElement.setAttribute(${JSON.stringify(ATRIBUTO_MODO)},m)}catch(e){}`;
