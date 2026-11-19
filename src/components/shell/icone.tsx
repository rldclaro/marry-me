// Ícones da navegação — traços copiados de docs/mockups/menu-*.html.
import type { IconeNav } from "@/lib/navegacao";

const TRACOS: Record<IconeNav, React.ReactNode> = {
  inicio: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
    </>
  ),
  contratos: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  vencimentos: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  checklist: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8.5 12l2.5 2.5 5-5" />
    </>
  ),
  categorias: (
    <>
      <path d="M12 3v9l6.5 3.5" />
      <circle cx="12" cy="12" r="9" />
    </>
  ),
  configuracoes: (
    <>
      <line x1="4" y1="8" x2="20" y2="8" />
      <circle cx="9" cy="8" r="2.2" />
      <line x1="4" y1="16" x2="20" y2="16" />
      <circle cx="15" cy="16" r="2.2" />
    </>
  ),
  convidados: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-1a5 5 0 0 1 10 0v1" />
      <path d="M16 6a3 3 0 0 1 0 5.5" />
      <path d="M15.5 14.5a5 5 0 0 1 5 4.5v1" />
    </>
  ),
  mais: (
    <>
      <circle cx="5" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="19" cy="12" r="1.5" />
    </>
  ),
  necessidades: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M8 11l2.5 2.5L16 8" />
    </>
  ),
};

export function Icone({ nome, className }: { nome: IconeNav; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {TRACOS[nome]}
    </svg>
  );
}
