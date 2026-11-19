"use client";
// Formulário de tarefa (criar ou editar): título + fase. Editar também permite remover.
import { useActionState, useEffect, useId, useTransition } from "react";
import { excluirTarefa, salvarTarefa, type EstadoTarefaForm } from "@/app/(app)/checklist/actions";
import { FASES, INFO_FASE, type Fase } from "@/lib/checklist/fases";
import { TITULO_MAX } from "@/lib/checklist/formulario";

const ESTILO_INPUT =
  "w-full rounded-[10px] border border-borda bg-superficie px-3 py-2.5 text-base outline-none focus:border-accent aria-invalid:border-vencido md:text-sm";

type Props = {
  /** null = nova tarefa */
  tarefa: { id: string; titulo: string; fase: Fase } | null;
  faseInicial: Fase;
  aoTerminar: () => void;
};

export function FormTarefa({ tarefa, faseInicial, aoTerminar }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoTarefaForm, FormData>(salvarTarefa.bind(null, tarefa?.id ?? null), undefined);
  const [removendo, iniciarRemocao] = useTransition();
  const id = useId();

  useEffect(() => {
    if (estado?.ok) aoTerminar();
  }, [estado, aoTerminar]);

  const erros = estado && !estado.ok ? estado.erros : {};
  const valores = estado && !estado.ok ? estado.valores : undefined;
  const ocupado = salvando || removendo;

  return (
    <form
      action={acao}
      noValidate
      aria-label={tarefa ? `Editar tarefa: ${tarefa.titulo}` : "Nova tarefa"}
      className="flex flex-col gap-3 rounded-2xl border border-borda bg-superficie p-4"
      onKeyDown={(e) => {
        if (e.key === "Escape") aoTerminar();
      }}
    >
      <div className="flex flex-col gap-1.5 text-sm">
        <label htmlFor={`${id}-titulo`} className="font-medium text-texto-2">
          Tarefa
        </label>
        <input
          id={`${id}-titulo`}
          name="titulo"
          autoFocus
          autoComplete="off"
          maxLength={TITULO_MAX}
          defaultValue={valores?.titulo ?? tarefa?.titulo ?? ""}
          placeholder="Ex.: Contratar o transporte dos noivos"
          aria-invalid={erros.titulo ? true : undefined}
          aria-describedby={erros.titulo ? `${id}-erro-titulo` : undefined}
          className={ESTILO_INPUT}
        />
        {erros.titulo && (
          <span id={`${id}-erro-titulo`} className="text-xs text-vencido">
            {erros.titulo}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5 text-sm">
        <label htmlFor={`${id}-fase`} className="font-medium text-texto-2">
          Fase
        </label>
        <select
          id={`${id}-fase`}
          name="fase"
          defaultValue={valores?.fase ?? tarefa?.fase ?? faseInicial}
          aria-invalid={erros.fase ? true : undefined}
          className={ESTILO_INPUT}
        >
          {FASES.map((f) => (
            <option key={f} value={f}>
              {INFO_FASE[f].titulo}
            </option>
          ))}
        </select>
        {erros.fase && <span className="text-xs text-vencido">{erros.fase}</span>}
      </div>

      {erros._form && (
        <p role="alert" className="text-sm text-vencido">
          {erros._form}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={ocupado}
          className="rounded-[10px] bg-accent px-4 py-2.5 text-sm font-medium text-sobre-accent hover:bg-accent-forte disabled:opacity-60"
        >
          {salvando ? "Salvando…" : tarefa ? "Salvar" : "Adicionar"}
        </button>
        <button
          type="button"
          onClick={aoTerminar}
          disabled={ocupado}
          className="rounded-[10px] border border-borda px-4 py-2.5 text-sm font-medium text-texto-2 hover:bg-hover disabled:opacity-60"
        >
          Cancelar
        </button>
        {tarefa && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => {
              if (window.confirm(`Remover a tarefa "${tarefa.titulo}"?`)) {
                iniciarRemocao(async () => {
                  await excluirTarefa(tarefa.id);
                  aoTerminar();
                });
              }
            }}
            className="ml-auto rounded-[10px] border border-vencido/30 px-4 py-2.5 text-sm font-medium text-vencido hover:bg-vencido-suave disabled:opacity-60"
          >
            {removendo ? "Removendo…" : "Remover"}
          </button>
        )}
      </div>
    </form>
  );
}
