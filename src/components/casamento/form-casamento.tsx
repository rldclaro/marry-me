"use client";
// Formulário do casal (nomes, data, orçamento) — usado no primeiro acesso e em Configurações.
// Visual dos campos: docs/mockups/onboarding.html.
import { useActionState } from "react";
import type { CasamentoFormValores, EstadoCasamentoForm } from "@/lib/casamento-form";

type Acao = (prev: EstadoCasamentoForm, fd: FormData) => Promise<EstadoCasamentoForm>;

const LABEL = "text-xs font-semibold tracking-[0.04em] text-suave";
const INPUT =
  "w-full rounded-xl border border-borda bg-superficie px-3.5 py-[13px] text-[15px] text-texto outline-none focus:border-accent aria-invalid:border-vencido";

function Campo(props: {
  id: string;
  rotulo: string;
  erro?: string;
  dica?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-[7px] ${props.className ?? ""}`}>
      <label className={LABEL} htmlFor={props.id}>
        {props.rotulo}
      </label>
      {props.children}
      {props.erro ? (
        <span id={`${props.id}-erro`} className="text-xs text-vencido">
          {props.erro}
        </span>
      ) : (
        props.dica && <span className="text-xs text-apagado">{props.dica}</span>
      )}
    </div>
  );
}

export function FormCasamento(props: {
  acao: Acao;
  valoresIniciais: CasamentoFormValores;
  rotuloBotao: string;
  rotuloPendente: string;
  rodape?: React.ReactNode;
}) {
  const [estado, acao, pendente] = useActionState(props.acao, undefined);
  const v = estado?.valores ?? props.valoresIniciais;
  const e = estado?.erros ?? {};
  const inv = (campo: keyof CasamentoFormValores) =>
    e[campo] ? { "aria-invalid": true as const, "aria-describedby": `${campo}-erro` } : {};

  return (
    // key: quando a action devolve valores, o form remonta com eles (inputs não controlados).
    <form key={JSON.stringify(v)} action={acao} noValidate className="flex flex-col gap-[18px]">
      <div className="flex gap-3">
        <Campo id="nomeNoivo1" rotulo="Noivo(a) 1" erro={e.nomeNoivo1} className="min-w-0 flex-1">
          <input id="nomeNoivo1" name="nomeNoivo1" defaultValue={v.nomeNoivo1} autoComplete="off" required className={INPUT} {...inv("nomeNoivo1")} />
        </Campo>
        <Campo id="nomeNoivo2" rotulo="Noivo(a) 2" erro={e.nomeNoivo2} className="min-w-0 flex-1">
          <input id="nomeNoivo2" name="nomeNoivo2" defaultValue={v.nomeNoivo2} autoComplete="off" required className={INPUT} {...inv("nomeNoivo2")} />
        </Campo>
      </div>

      <Campo id="dataCasamento" rotulo="Data do casamento" erro={e.dataCasamento} dica="Pode deixar em branco e definir depois.">
        <input id="dataCasamento" name="dataCasamento" type="date" defaultValue={v.dataCasamento} className={INPUT} {...inv("dataCasamento")} />
      </Campo>

      <Campo
        id="orcamentoPlanejado"
        rotulo="Orçamento planejado"
        erro={e.orcamentoPlanejado}
        dica="Quanto vocês pretendem gastar no total — a meta."
      >
        <input
          id="orcamentoPlanejado"
          name="orcamentoPlanejado"
          inputMode="decimal"
          placeholder="R$ 90.000"
          defaultValue={v.orcamentoPlanejado}
          className={INPUT}
          {...inv("orcamentoPlanejado")}
        />
      </Campo>

      {e._form && (
        <p role="alert" className="rounded-[10px] bg-vencido-suave px-3 py-2 text-sm text-vencido">
          {e._form}
        </p>
      )}

      <button
        type="submit"
        disabled={pendente}
        className="mt-2 rounded-xl bg-accent p-[15px] text-[15px] font-semibold text-sobre-accent hover:bg-accent-forte disabled:opacity-60"
      >
        {pendente ? props.rotuloPendente : props.rotuloBotao}
      </button>
      {props.rodape}
    </form>
  );
}
