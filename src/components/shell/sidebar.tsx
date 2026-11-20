"use client";
// Sidebar (desktop) — docs/mockups/menu-desktop.html
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ITENS_DESKTOP, ITENS_EM_BREVE, rotaAtiva } from "@/lib/navegacao";
import { Icone } from "./icone";
import type { CasalShell } from "./tipos";

export function Sidebar({ casal }: { casal: CasalShell }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen print:hidden w-[266px] flex-none flex-col border-r border-borda bg-superficie px-[18px] py-6 md:flex">
      {/* Marca */}
      <div className="flex items-center gap-3 px-1.5 pb-2">
        <div className="flex size-10 flex-none items-center justify-center rounded-xl bg-accent-suave">
          <span className="font-serif text-[17px] font-semibold tracking-[0.04em] text-accent-texto">{casal.selo}</span>
        </div>
        <div className="min-w-0">
          <div className="font-serif text-[19px] font-semibold uppercase tracking-[0.14em]">Marry Me</div>
          <div className="truncate text-xs text-suave">{casal.nome}</div>
        </div>
      </div>

      <div className="mx-1.5 my-4 h-px bg-divisor" />

      {/* Navegação */}
      <nav aria-label="Principal" className="flex flex-col gap-1">
        {ITENS_DESKTOP.map((item) => {
          const ativo = rotaAtiva(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={ativo ? "page" : undefined}
              className={`flex items-center gap-3 rounded-[10px] px-[13px] py-[11px] text-sm transition-colors ${
                ativo ? "bg-accent-suave font-medium text-accent-texto" : "text-texto-2 hover:bg-hover"
              }`}
            >
              <Icone nome={item.icone} className="size-[19px] flex-none" />
              {item.rotulo}
            </Link>
          );
        })}

        {ITENS_EM_BREVE.length > 0 && (
          <div className="mt-3.5 px-[13px] pb-1.5 text-[11px] uppercase tracking-[0.08em] text-apagado">Em breve</div>
        )}
        {ITENS_EM_BREVE.map((item) => (
          <div
            key={item.rotulo}
            aria-disabled="true"
            className="flex items-center gap-3 rounded-[10px] px-[13px] py-[11px] text-sm text-apagado"
          >
            <Icone nome={item.icone} className="size-[19px] flex-none" />
            {item.rotulo}
            <span className="ml-auto rounded-full bg-divisor px-2 py-0.5 text-[10px] font-medium text-suave">{item.selo}</span>
          </div>
        ))}
      </nav>

      <div className="grow" />

      {/* Rodapé: casal */}
      <div className="flex items-center gap-2.5 rounded-xl border border-borda p-3">
        <div className="flex size-[34px] flex-none items-center justify-center rounded-full bg-accent text-[13px] font-semibold text-sobre-accent">
          {casal.iniciais}
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium">{casal.nome}</div>
          <div className="text-xs text-accent-texto">{casal.contagem}</div>
        </div>
      </div>
    </aside>
  );
}
