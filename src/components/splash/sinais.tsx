"use client";
// Sinais auxiliares da splash.
import { useEffect } from "react";
import { ATRIBUTO_PULAR, EVENTO_PAGINA_PRONTA } from "@/lib/splash";

declare global {
  interface Window {
    __mmPaginaProntaSeq?: number;
  }
}

/** Renderizado JUNTO com o conteúdo da página: quando monta, os dados já chegaram (marco "dados"). */
export function SinalPaginaPronta() {
  useEffect(() => {
    window.__mmPaginaProntaSeq = (window.__mmPaginaProntaSeq ?? 0) + 1;
    window.dispatchEvent(new Event(EVENTO_PAGINA_PRONTA));
  }, []);
  return null;
}

/**
 * No layout raiz. Se a página inicial NÃO tem splash (ex.: /login após F5), remove a marca de
 * "pular" do <html> — senão a splash que monta depois do login seria escondida pelo CSS.
 * Quando há splash na página, é ela mesma quem remove a marca (depois de decidir).
 */
export function LimparMarcaSplash() {
  useEffect(() => {
    if (!document.querySelector(".mm-splash")) document.documentElement.removeAttribute(ATRIBUTO_PULAR);
  }, []);
  return null;
}
