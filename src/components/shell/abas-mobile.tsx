"use client";
// Barra de abas no rodapé (mobile) — docs/mockups/menu-mobile.html
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ITENS_MOBILE, rotaAtiva } from "@/lib/navegacao";
import { Icone } from "./icone";

export function AbasMobile() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-borda bg-superficie px-2 pt-2.5 pb-[max(14px,env(safe-area-inset-bottom))] md:hidden"
    >
      {ITENS_MOBILE.map((item) => {
        const ativo = rotaAtiva(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={ativo ? "page" : undefined}
            className={`flex flex-1 basis-0 flex-col items-center gap-1 text-[11px] ${
              ativo ? "font-medium text-accent-texto" : "text-suave"
            }`}
          >
            <Icone nome={item.icone} className="size-[22px]" />
            {item.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
