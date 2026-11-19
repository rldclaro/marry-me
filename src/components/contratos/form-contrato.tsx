"use client";
// Formulário de contrato (criar/editar) com React Hook Form + validação Zod/service
// e PRÉVIA ao vivo das parcelas geradas. A validação que vale é refeita no servidor.
import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm, type Resolver } from "react-hook-form";
import { salvarContrato } from "@/app/(app)/contratos/actions";
import { CATEGORIAS, INFO_CATEGORIA } from "@/lib/contratos/categorias";
import { interpretarContratoForm, type ContratoFormValores } from "@/lib/contratos/formulario";
import { gerarParcelas } from "@/lib/contratos/parcelas";
import { formatarBRL } from "@/lib/dinheiro";
import { formatarDataCurta } from "@/lib/datas";

// Resolver próprio (sem @hookform/resolvers): usa a mesma função do servidor.
// Devolve os valores CRUS (texto) para poderem ir à server action sem conversão.
const resolver: Resolver<ContratoFormValores> = async (valores) => {
  const r = interpretarContratoForm(valores);
  if (r.ok) return { values: valores, errors: {} };
  return {
    values: {},
    errors: Object.fromEntries(Object.entries(r.erros).map(([campo, message]) => [campo, { type: "validate", message }])),
  };
};

const ESTILO_INPUT =
  "w-full rounded-[10px] border border-borda bg-superficie px-3 py-2.5 text-base outline-none focus:border-accent read-only:bg-fundo read-only:text-suave aria-invalid:border-vencido";

function Campo(props: { rotulo: string; dica?: string; erro?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 text-sm ${props.className ?? ""}`}>
      <span className="font-medium text-texto-2">{props.rotulo}</span>
      {props.children}
      {props.erro ? (
        <span className="text-xs text-vencido">{props.erro}</span>
      ) : (
        props.dica && <span className="text-xs text-suave">{props.dica}</span>
      )}
    </label>
  );
}

function Previa({ valores }: { valores: ContratoFormValores }) {
  const r = interpretarContratoForm(valores);
  if (!r.ok) {
    return <p className="text-sm text-suave">Preencha valor, entrada, nº de parcelas e 1º vencimento para ver as parcelas.</p>;
  }
  const { termos } = r.dados;
  const parcelas = gerarParcelas(termos);
  const visiveis = parcelas.length > 6 ? [...parcelas.slice(0, 3), null, ...parcelas.slice(-2)] : parcelas;

  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className="text-texto-2">
        {termos.entrada.gt(0) && <>Entrada {formatarBRL(termos.entrada, { centavos: "sempre" })} + </>}
        {parcelas.length === 0 ? "sem parcelas" : `${parcelas.length}× de ${formatarBRL(parcelas.at(-1)!.valor, { centavos: "sempre" })}`}
        {parcelas.length > 0 && !parcelas[0].valor.equals(parcelas.at(-1)!.valor) && (
          <span className="text-suave"> (centavos de arredondamento nas primeiras)</span>
        )}
      </p>
      {parcelas.length > 0 && (
        <ul className="flex flex-col divide-y divide-divisor rounded-[10px] border border-borda bg-superficie">
          {visiveis.map((p, i) =>
            p ? (
              <li key={p.numero} className="flex justify-between px-3 py-2 tabular-nums">
                <span className="text-suave">
                  {p.numero}ª · {formatarDataCurta(p.vencimento)}
                </span>
                <span className="font-medium">{formatarBRL(p.valor, { centavos: "sempre" })}</span>
              </li>
            ) : (
              <li key={`gap-${i}`} className="px-3 py-1 text-center text-suave">
                ⋯
              </li>
            ),
          )}
        </ul>
      )}
      <p className="text-xs font-medium text-pago">
        ✓ Entrada + parcelas = {formatarBRL(termos.valorTotal, { centavos: "sempre" })}
      </p>
    </div>
  );
}

export function FormContrato(props: {
  contratoId: string | null;
  valoresIniciais: ContratoFormValores;
  /** Contrato com parcelas pagas: valores e parcelas não podem mudar. */
  termosBloqueados?: boolean;
}) {
  const [erroGeral, setErroGeral] = useState<string>();
  const [pendente, iniciar] = useTransition();
  const { register, handleSubmit, watch, setError, formState } = useForm<ContratoFormValores>({
    defaultValues: props.valoresIniciais,
    resolver,
  });
  const e = formState.errors;
  const ro = props.termosBloqueados ?? false;

  const enviar = handleSubmit((valores) => {
    setErroGeral(undefined);
    iniciar(async () => {
      const r = await salvarContrato(props.contratoId, valores);
      // Sucesso = a action redireciona; só voltamos aqui com erros.
      if (r?.erros) {
        for (const [campo, msg] of Object.entries(r.erros)) {
          if (campo === "_form") setErroGeral(msg);
          else setError(campo as keyof ContratoFormValores, { type: "server", message: msg });
        }
      }
    });
  });

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      <section className="grid gap-4 rounded-2xl border border-borda bg-superficie p-4 md:grid-cols-2 md:p-5">
        <Campo rotulo="Fornecedor" erro={e.fornecedor?.message} className="md:col-span-2">
          <input {...register("fornecedor")} aria-invalid={!!e.fornecedor} autoComplete="off" placeholder="Ex.: Buffet Sabor & Arte" className={ESTILO_INPUT} />
        </Campo>
        <Campo rotulo="Categoria" erro={e.categoria?.message} className="md:col-span-2">
          <select {...register("categoria")} aria-invalid={!!e.categoria} className={ESTILO_INPUT}>
            <option value="">Escolha…</option>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {INFO_CATEGORIA[c].rotulo}
              </option>
            ))}
          </select>
        </Campo>
      </section>

      <section className="grid gap-4 rounded-2xl border border-borda bg-superficie p-4 md:grid-cols-2 md:p-5">
        {ro && (
          <p className="rounded-[10px] bg-avencer-suave px-3 py-2 text-sm text-avencer md:col-span-2">
            Este contrato tem parcelas pagas: valores e parcelas ficam bloqueados. Desmarque os pagamentos para alterá-los.
          </p>
        )}
        <Campo rotulo="Valor total (R$)" erro={e.valorTotal?.message}>
          <input {...register("valorTotal")} readOnly={ro} aria-invalid={!!e.valorTotal} inputMode="decimal" placeholder="22.000,00" className={ESTILO_INPUT} />
        </Campo>
        <Campo rotulo="Entrada (R$)" dica="Valor pago na assinatura. 0 se não houver." erro={e.entrada?.message}>
          <input {...register("entrada")} readOnly={ro} aria-invalid={!!e.entrada} inputMode="decimal" placeholder="0" className={ESTILO_INPUT} />
        </Campo>
        <Campo rotulo="Nº de parcelas" dica="0 se a entrada quitar tudo." erro={e.numeroParcelas?.message}>
          <input {...register("numeroParcelas")} readOnly={ro} aria-invalid={!!e.numeroParcelas} type="number" inputMode="numeric" min={0} max={120} className={ESTILO_INPUT} />
        </Campo>
        <Campo rotulo="1º vencimento" erro={e.primeiroVencimento?.message}>
          <input {...register("primeiroVencimento")} readOnly={ro} aria-invalid={!!e.primeiroVencimento} type="date" className={ESTILO_INPUT} />
        </Campo>
        <Campo
          rotulo="Dia de vencimento (opcional)"
          dica="Para as parcelas seguintes. Vazio = mesmo dia do 1º vencimento."
          erro={e.diaVencimento?.message}
          className="md:col-span-2"
        >
          <input {...register("diaVencimento")} readOnly={ro} aria-invalid={!!e.diaVencimento} type="number" inputMode="numeric" min={1} max={31} className={`${ESTILO_INPUT} md:max-w-[200px]`} />
        </Campo>
      </section>

      {!ro && (
        <section className="rounded-2xl border border-borda bg-chip p-4 md:p-5" aria-live="polite">
          <h2 className="mb-2 text-sm font-bold">Prévia das parcelas</h2>
          <Previa valores={watch()} />
        </section>
      )}

      {erroGeral && (
        <p role="alert" className="rounded-[10px] bg-vencido-suave px-3 py-2 text-sm text-vencido">
          {erroGeral}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pendente} className="rounded-[10px] bg-accent px-5 py-2.5 text-sm font-medium text-sobre-accent hover:bg-accent-forte disabled:opacity-60">
          {pendente ? "Salvando…" : props.contratoId ? "Salvar alterações" : "Criar contrato"}
        </button>
        <Link href={props.contratoId ? `/contratos/${props.contratoId}` : "/contratos"} className="rounded-[10px] border border-borda bg-superficie px-5 py-2.5 text-sm font-medium text-texto-2 hover:bg-hover">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
