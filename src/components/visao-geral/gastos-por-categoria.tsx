// "Gastos por categoria" — mockup visao-geral-desktop.html.
// Barras relativas à maior categoria; tons de rosé por posição (1–2, 3–5, demais), como no mockup.
import Link from "next/link";
import type { VisaoGeral } from "@/lib/visao-geral";
import { INFO_CATEGORIA } from "@/lib/contratos/categorias";
import { formatarBRL } from "@/lib/dinheiro";
import { Cartao } from "./cartao";

function tom(posicao: number) {
  if (posicao < 2) return "bg-accent";
  if (posicao < 5) return "bg-accent-2";
  return "bg-accent-3";
}

export function GastosPorCategoria({ visao, className = "" }: { visao: VisaoGeral; className?: string }) {
  return (
    <Cartao className={`min-w-0 px-4 py-[18px] md:flex-[1_1_320px] md:p-6 ${className}`}>
      <h2 className="mb-4 text-[15px] font-bold md:text-base">Gastos por categoria</h2>

      {visao.categorias.length === 0 ? (
        <p className="text-sm text-suave">
          Sem contratos ainda. <Link href="/contratos/novo" className="font-semibold text-accent-texto">Cadastre o primeiro</Link>.
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {visao.categorias.map((c, i) => (
              <li key={c.categoria}>
                <div className="mb-1.5 flex justify-between gap-3 text-sm">
                  <span className="font-semibold">{INFO_CATEGORIA[c.categoria].rotulo}</span>
                  <span className="text-texto-2 tabular-nums">{formatarBRL(c.total)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-divisor" aria-hidden="true">
                  <div className={`h-full ${tom(i)}`} style={{ width: `${c.percentualDoMaior}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-[18px] flex justify-between border-t border-divisor pt-4 text-sm font-bold">
            <span>Total</span>
            <span className="tabular-nums">{formatarBRL(visao.custoTotal)}</span>
          </div>
        </>
      )}
    </Cartao>
  );
}
