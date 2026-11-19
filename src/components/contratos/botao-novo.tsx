// "+" quadrado no mobile (mockup contratos.html) / "+ Novo contrato" no desktop (mockup menu-desktop.html).
import Link from "next/link";

export function BotaoNovoContrato() {
  return (
    <Link
      href="/contratos/novo"
      aria-label="Novo contrato"
      className="flex size-10 flex-none items-center justify-center rounded-[10px] bg-accent text-[22px] leading-none text-sobre-accent hover:bg-accent-forte md:size-auto md:px-4 md:py-2.5 md:text-sm md:font-medium"
    >
      <span aria-hidden="true" className="md:hidden">+</span>
      <span aria-hidden="true" className="hidden md:inline">+ Novo contrato</span>
    </Link>
  );
}
