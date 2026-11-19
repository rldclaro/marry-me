"use client";
// Barra de abas no rodapé (mobile) — docs/mockups/convidados.html (proposta com "Mais").
// Início, Contratos, Vencimentos, Convidados + "Mais", que abre Checklist, Categorias e Configurações.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ITENS_MAIS, ITENS_MOBILE, maisAtivo, rotaAtiva } from "@/lib/navegacao";
import { Icone } from "./icone";

const ESTILO_ABA = "flex flex-1 basis-0 flex-col items-center gap-1 text-[11px]";
const corDaAba = (ativo: boolean) => (ativo ? "font-medium text-accent-texto" : "text-suave");

export function AbasMobile() {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);

  // Mudou de tela → fecha o "Mais" (ajuste de estado durante a renderização, padrão do React).
  const [rotaAnterior, setRotaAnterior] = useState(pathname);
  if (rotaAnterior !== pathname) {
    setRotaAnterior(pathname);
    setAberto(false);
  }

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  return (
    <>
      {/* Toque fora fecha o menu. */}
      {aberto && <div aria-hidden="true" onClick={() => setAberto(false)} className="fixed inset-0 z-10 bg-texto/10 md:hidden print:hidden" />}

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-borda bg-superficie px-2 pt-2.5 pb-[max(14px,env(safe-area-inset-bottom))] md:hidden print:hidden"
      >
        {ITENS_MOBILE.map((item) => {
          const ativo = rotaAtiva(pathname, item.href);
          return (
            <Link key={item.href} href={item.href} aria-current={ativo ? "page" : undefined} className={`${ESTILO_ABA} ${corDaAba(ativo)}`}>
              <Icone nome={item.icone} className="size-[22px]" />
              {item.rotulo}
            </Link>
          );
        })}

        <button
          type="button"
          aria-expanded={aberto}
          aria-controls="menu-mais"
          onClick={() => setAberto((v) => !v)}
          className={`${ESTILO_ABA} ${corDaAba(aberto || maisAtivo(pathname))}`}
        >
          <Icone nome="mais" className="size-[22px]" />
          Mais
        </button>

        {aberto && (
          <div
            id="menu-mais"
            className="absolute right-2 bottom-full mb-2 flex w-56 flex-col rounded-2xl border border-borda bg-superficie p-1.5 shadow-lg"
          >
            {ITENS_MAIS.map((item) => {
              const ativo = rotaAtiva(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={ativo ? "page" : undefined}
                  onClick={() => setAberto(false)}
                  className={`flex items-center gap-3 rounded-[10px] px-3 py-3 text-sm ${
                    ativo ? "bg-accent-suave font-medium text-accent-texto" : "text-texto-2 hover:bg-hover"
                  }`}
                >
                  <Icone nome={item.icone} className="size-5 flex-none" />
                  {item.rotulo}
                </Link>
              );
            })}
          </div>
        )}
      </nav>
    </>
  );
}
