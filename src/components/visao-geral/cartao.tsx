// Cartão base do painel (fundo branco, borda, raio 14/16, sombra leve) — mockups visao-geral-*.
export function Cartao({ children, className = "", as: Tag = "section", ...rest }: {
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div";
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`rounded-[14px] border border-borda bg-superficie shadow-cartao md:rounded-2xl ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

export const ROTULO_KPI = "text-[11px] font-semibold tracking-[0.05em] text-suave uppercase md:text-xs md:tracking-[0.06em]";
