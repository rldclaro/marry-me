"use client";
// Sinais auxiliares da splash — sem <script> inline (o React 19 avisa sobre <script> criado no cliente).
import { useEffect, useRef, useSyncExternalStore } from "react";
import { ATRIBUTO_PULAR, EVENTO_PAGINA_PRONTA } from "@/lib/splash";

declare global {
  interface Window {
    __mmPaginaProntaSeq?: number;
  }
}

const nuncaMuda = () => () => {};

/**
 * Este componente está sendo HIDRATADO (veio no HTML de um carregamento completo) ou foi montado do
 * zero no cliente (navegação interna)? Durante a hidratação o React usa o snapshot "do servidor" (true);
 * numa montagem no cliente, o "do cliente" (false). Guardamos o valor da 1ª renderização.
 * Vale por componente — não depende da ordem em que o React hidrata as partes da página.
 */
export function useMontadoNaHidratacao(): boolean {
  const hidratando = useSyncExternalStore(nuncaMuda, () => false, () => true);
  return useRef(hidratando).current;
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
 * No layout raiz. Se a página inicial NÃO tem splash (ex.: /login após F5), remove a marca de "pular"
 * do <html> depois da hidratação — senão a splash que monta depois do login seria escondida pelo CSS.
 * (Quando há splash na página, é ela mesma quem remove a marca, depois de decidir.)
 */
export function MarcaHidratacao() {
  useEffect(() => {
    if (!document.querySelector(".mm-splash")) document.documentElement.removeAttribute(ATRIBUTO_PULAR);
  }, []);
  return null;
}
