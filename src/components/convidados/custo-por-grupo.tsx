// "Custo por grupo" (destaque): pessoas do grupo × custo por pessoa, com barra relativa ao maior grupo.
import type { ResumoConvidados } from "@/lib/convidados/custos";
import { formatarBRL } from "@/lib/dinheiro";

/** Tom da barra como no mockup: grupos maiores no accent, menores em tons mais claros. */
const corDaBarra = (p: number) => (p >= 0.85 ? "bg-accent" : p >= 0.5 ? "bg-accent-2" : "bg-accent-3");

export function CustoPorGrupo({ resumo }: { resumo: ResumoConvidados }) {
  return (
    <section aria-labelledby="custo-por-grupo" className="rounded-2xl border border-borda bg-superficie p-4">
      <h2 id="custo-por-grupo" className="mb-3.5 text-[15px] font-bold">
        Custo por grupo
      </h2>
      {resumo.grupos.length === 0 ? (
        <p className="text-sm text-suave">Os grupos aparecem aqui conforme você cadastra os convidados.</p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {resumo.grupos.map((g) => (
            <li key={g.grupo}>
              <div className="mb-1.5 flex justify-between gap-3 text-sm">
                <span className="min-w-0 truncate font-semibold">{g.grupo}</span>
                <span className="flex-none tabular-nums">
                  <span className="text-suave">{g.pessoas} ·</span> {g.valor ? formatarBRL(g.valor.toDecimalPlaces(0)) : "—"}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`${g.grupo}: ${g.pessoas} ${g.pessoas === 1 ? "pessoa" : "pessoas"}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(g.proporcao * 100)}
                className="h-2 overflow-hidden rounded-full bg-divisor"
              >
                <div className={`h-full ${corDaBarra(g.proporcao)}`} style={{ width: `${g.proporcao * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {resumo.custoTotal.isZero() && resumo.pessoas > 0 && (
        <p className="mt-3 text-xs text-suave">Ainda não há contratos: o custo vem da soma dos contratos.</p>
      )}
    </section>
  );
}
