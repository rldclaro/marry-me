// KPIs: pessoas (e confirmados) e custo por pessoa — principal por TODOS, secundário por confirmados.
import type { ResumoConvidados } from "@/lib/convidados/custos";
import { formatarBRL } from "@/lib/dinheiro";

function Kpi({ rotulo, valor, children }: { rotulo: string; valor: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-borda bg-superficie px-4 py-3.5">
      <p className="text-[11px] font-semibold tracking-[0.05em] text-suave uppercase">{rotulo}</p>
      <p className="mt-1.5 text-[22px] font-bold tabular-nums">{valor}</p>
      <div className="text-xs">{children}</div>
    </div>
  );
}

/** Valor por pessoa sem centavos, como no mockup (R$ 583). */
const porPessoa = (v: ResumoConvidados["custoPorPessoa"]) => (v ? formatarBRL(v.toDecimalPlaces(0)) : "—");

export function KpisConvidados({ resumo }: { resumo: ResumoConvidados }) {
  const { pessoas, confirmados, recusados, custoTotal, custoPorPessoa, custoPorConfirmado } = resumo;
  return (
    <div className="grid grid-cols-2 gap-3">
      <Kpi rotulo="Pessoas" valor={String(pessoas)}>
        <p className="text-pago">
          {confirmados} {confirmados === 1 ? "confirmado" : "confirmados"}
        </p>
        {recusados > 0 && (
          <p className="mt-0.5 text-suave">
            {recusados} {recusados === 1 ? "recusou" : "recusaram"} (fora da conta)
          </p>
        )}
      </Kpi>
      <Kpi rotulo="Custo por pessoa" valor={porPessoa(custoPorPessoa)}>
        {pessoas > 0 ? (
          <>
            <p className="text-suave tabular-nums">
              {formatarBRL(custoTotal.toDecimalPlaces(0))} ÷ {pessoas}
            </p>
            <p className="mt-0.5 text-texto-2 tabular-nums">
              Por confirmado: <span className="font-semibold">{porPessoa(custoPorConfirmado)}</span>
            </p>
          </>
        ) : (
          <p className="text-suave">Cadastre convidados para calcular</p>
        )}
      </Kpi>
    </div>
  );
}
