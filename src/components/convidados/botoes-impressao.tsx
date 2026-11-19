"use client";
// Botões da página de impressão (não aparecem no papel).
import Link from "next/link";

export function BotoesImpressao() {
  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button
        type="button"
        onClick={() => window.print()}
        className="rounded-[10px] bg-accent px-4 py-2.5 text-sm font-medium text-sobre-accent hover:bg-accent-forte"
      >
        Imprimir / salvar PDF
      </button>
      <Link href="/convidados" className="rounded-[10px] border border-borda px-4 py-2.5 text-sm font-medium text-texto-2 hover:bg-hover">
        Voltar
      </Link>
      <p className="w-full text-xs text-suave">Dica: na janela de impressão, escolha “Salvar como PDF” como destino.</p>
    </div>
  );
}
