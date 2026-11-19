// Barra superior (mobile) — docs/mockups/menu-mobile.html
import Link from "next/link";
import { Icone } from "./icone";
import type { CasalShell } from "./tipos";

export function TopoMobile({ casal }: { casal: CasalShell }) {
  return (
    <header className="sticky top-0 z-10 flex print:hidden items-center justify-between border-b border-borda bg-superficie px-5 py-4 md:hidden">
      <div className="flex items-center gap-2.5">
        <div className="flex size-[34px] items-center justify-center rounded-[10px] bg-accent-suave">
          <span className="font-serif text-sm font-semibold text-accent-texto">{casal.selo}</span>
        </div>
        <span className="font-serif text-lg font-semibold uppercase tracking-[0.14em]">Marry Me</span>
      </div>
      <Link href="/configuracoes" aria-label="Configurações" className="text-suave">
        <Icone nome="configuracoes" className="size-5" />
      </Link>
    </header>
  );
}
