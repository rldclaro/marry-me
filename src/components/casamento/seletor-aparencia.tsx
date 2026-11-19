"use client";
// Aparência: Claro / Escuro / Sistema. Preferência deste DISPOSITIVO (localStorage) — não vai ao banco,
// então cada pessoa do casal pode usar um modo diferente. Aplica na hora, sem recarregar.
import { useSyncExternalStore } from "react";
import {
  CHAVE_APARENCIA, MODOS_APARENCIA, ROTULOS_APARENCIA, aplicarAparencia, lerAparencia, type ModoAparencia,
} from "@/lib/aparencia";

const EVENTO_LOCAL = "mm:aparencia";

function assinar(aoMudar: () => void) {
  const aoArmazenar = (e: StorageEvent) => e.key === CHAVE_APARENCIA && aoMudar();
  window.addEventListener("storage", aoArmazenar); // outra aba mudou
  window.addEventListener(EVENTO_LOCAL, aoMudar); //  esta aba mudou
  return () => {
    window.removeEventListener("storage", aoArmazenar);
    window.removeEventListener(EVENTO_LOCAL, aoMudar);
  };
}

function lerDoNavegador(): ModoAparencia {
  try {
    return lerAparencia(window.localStorage);
  } catch {
    return lerAparencia(null);
  }
}

export function SeletorAparencia() {
  // No servidor não sabemos a escolha (está no aparelho): nenhum botão aparece marcado até hidratar.
  const atual = useSyncExternalStore<ModoAparencia | null>(assinar, lerDoNavegador, () => null);

  function escolher(modo: ModoAparencia) {
    let armazenamento: Storage | null = null;
    try {
      armazenamento = window.localStorage;
    } catch {
      /* sem storage */
    }
    aplicarAparencia(modo, document.documentElement, armazenamento);
    window.dispatchEvent(new Event(EVENTO_LOCAL));
  }

  return (
    <div role="radiogroup" aria-label="Aparência" className="grid grid-cols-3 gap-1 rounded-xl bg-divisor p-1">
      {MODOS_APARENCIA.map((modo) => {
        const ativo = atual === modo;
        return (
          <button
            key={modo}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => escolher(modo)}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              ativo ? "bg-superficie text-texto shadow-cartao" : "text-texto-2 hover:text-texto"
            }`}
          >
            {ROTULOS_APARENCIA[modo]}
          </button>
        );
      })}
    </div>
  );
}
