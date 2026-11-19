// Cabeçalho de página (título + subtítulo + ação opcional) — padrão dos mockups.
export function Cabecalho({ titulo, subtitulo, acao }: { titulo: string; subtitulo?: string; acao?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 md:mb-7">
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold tracking-[-0.01em] md:text-[26px]">{titulo}</h1>
        {subtitulo && <p className="mt-0.5 text-[13px] text-suave md:mt-1 md:text-sm">{subtitulo}</p>}
      </div>
      {acao}
    </div>
  );
}

/** Cartão "em construção" para as telas que ainda não foram implementadas. */
export function EmConstrucao({ etapa, children }: { etapa: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-borda bg-superficie p-5 md:px-[22px]">
      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-suave">Em construção · {etapa}</p>
      {children && <div className="mt-2 text-sm text-texto-2">{children}</div>}
    </div>
  );
}
