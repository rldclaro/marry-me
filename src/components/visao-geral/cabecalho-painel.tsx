// "Painel do casamento / Nosso Casamento" + cartão da data — mockups visao-geral-desktop/mobile.
import Link from "next/link";
import { diasAteCasamento, formatarDataLonga, textoContagem } from "@/lib/casal";
import { dateParaCivil, formatarDiaMes } from "@/lib/datas";

function IconeCalendario({ tamanho }: { tamanho: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-accent-texto">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

export function CabecalhoPainel({ nomeCasal, dataCasamento }: { nomeCasal: string; dataCasamento: Date | null }) {
  const contagem = textoContagem(diasAteCasamento(dataCasamento));
  const civil = dataCasamento ? dateParaCivil(dataCasamento) : null;

  return (
    <header className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-5">
      <div className="min-w-0">
        <div className="mb-1 text-[11px] font-semibold tracking-[0.1em] text-accent-texto uppercase md:mb-1.5 md:text-xs">Painel do casamento</div>
        <h1 className="font-display text-[28px] leading-[1.05] font-semibold tracking-[-0.01em] md:text-[clamp(32px,4vw,44px)]">
          Nosso Casamento
        </h1>
        <div className="mt-2 hidden text-sm font-semibold tracking-[0.04em] text-suave uppercase md:block">{nomeCasal}</div>
      </div>

      {/* Mobile: linha compacta */}
      <div className="flex items-center gap-2 rounded-xl border border-borda bg-superficie px-3.5 py-2.5 md:hidden">
        <IconeCalendario tamanho={18} />
        <span className="text-sm font-semibold">{civil ? `${formatarDiaMes(civil)} ${civil.slice(0, 4)}` : "Data a definir"}</span>
        {civil ? (
          <span className="ml-auto text-[13px] font-semibold text-accent-texto">{contagem}</span>
        ) : (
          <Link href="/configuracoes/casal" className="ml-auto text-[13px] font-semibold text-accent-texto">
            defina a data
          </Link>
        )}
      </div>

      {/* Desktop: cartão */}
      <div className="hidden items-center gap-3.5 rounded-2xl border border-borda bg-superficie px-5 py-3.5 shadow-cartao md:flex">
        <div className="flex size-11 flex-none items-center justify-center rounded-xl bg-accent-suave">
          <IconeCalendario tamanho={22} />
        </div>
        <div>
          <div className="text-xs font-semibold tracking-[0.06em] text-suave uppercase">Data do casamento</div>
          <div className="text-lg font-bold tracking-[-0.01em]">{dataCasamento ? formatarDataLonga(dataCasamento) : "A definir"}</div>
          {dataCasamento ? (
            <div className="text-[13px] font-semibold text-accent-texto">{contagem}</div>
          ) : (
            <Link href="/configuracoes/casal" className="text-[13px] font-semibold text-accent-texto hover:text-texto">
              defina a data →
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
