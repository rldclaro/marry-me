"use client";
// Formulário de convidado (criar ou editar). Editar também permite remover.
import { useActionState, useEffect, useId, useTransition } from "react";
import { excluirConvidado, salvarConvidado, type EstadoConvidadoForm } from "@/app/(app)/convidados/actions";
import { LIMITES } from "@/lib/convidados/formulario";
import { INFO_STATUS, STATUS_CONVIDADO, type StatusConvidado } from "@/lib/convidados/status";

const ESTILO_INPUT =
  "w-full rounded-[10px] border border-borda bg-superficie px-3 py-2.5 text-base outline-none focus:border-accent aria-invalid:border-vencido md:text-sm";

export type ConvidadoItem = {
  id: string;
  nome: string;
  grupo: string;
  quantidade: number;
  status: StatusConvidado;
  mesa: string | null;
  presente: boolean;
  observacao: string | null;
};

type Props = { convidado: ConvidadoItem | null; grupos: readonly string[]; aoTerminar: () => void };

export function FormConvidado({ convidado, grupos, aoTerminar }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoConvidadoForm, FormData>(
    salvarConvidado.bind(null, convidado?.id ?? null),
    undefined,
  );
  const [removendo, iniciarRemocao] = useTransition();
  const id = useId();

  useEffect(() => {
    if (estado?.ok) aoTerminar();
  }, [estado, aoTerminar]);

  const erros = estado && !estado.ok ? estado.erros : {};
  const v = estado && !estado.ok ? estado.valores : undefined;
  const ocupado = salvando || removendo;

  const campo = (nome: "nome" | "grupo" | "quantidade" | "mesa" | "observacao", rotulo: string, input: React.ReactNode, classe = "") => (
    <div className={`flex flex-col gap-1.5 text-sm ${classe}`}>
      <label htmlFor={`${id}-${nome}`} className="font-medium text-texto-2">
        {rotulo}
      </label>
      {input}
      {erros[nome] && (
        <span id={`${id}-erro-${nome}`} className="text-xs text-vencido">
          {erros[nome]}
        </span>
      )}
    </div>
  );
  const attrs = (nome: "nome" | "grupo" | "quantidade" | "mesa" | "observacao") => ({
    id: `${id}-${nome}`,
    name: nome,
    "aria-invalid": erros[nome] ? true : undefined,
    "aria-describedby": erros[nome] ? `${id}-erro-${nome}` : undefined,
    className: ESTILO_INPUT,
  });

  return (
    <form
      action={acao}
      noValidate
      aria-label={convidado ? `Editar convidado: ${convidado.nome}` : "Novo convidado"}
      className="grid gap-3 rounded-2xl border border-borda bg-superficie p-4 md:grid-cols-2"
      onKeyDown={(e) => {
        if (e.key === "Escape") aoTerminar();
      }}
    >
      {campo(
        "nome",
        "Nome",
        <input {...attrs("nome")} autoFocus autoComplete="off" maxLength={LIMITES.nome} defaultValue={v?.nome ?? convidado?.nome ?? ""} placeholder="Ex.: Família Silva" />,
        "md:col-span-2",
      )}
      {campo(
        "grupo",
        "Grupo",
        <>
          <input {...attrs("grupo")} list={`${id}-grupos`} autoComplete="off" maxLength={LIMITES.grupo} defaultValue={v?.grupo ?? convidado?.grupo ?? ""} placeholder="Ex.: Pais da noiva" />
          <datalist id={`${id}-grupos`}>
            {grupos.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </>,
      )}
      {campo(
        "quantidade",
        "Pessoas",
        <input {...attrs("quantidade")} type="number" inputMode="numeric" min={1} max={LIMITES.quantidadeMax} defaultValue={v?.quantidade ?? convidado?.quantidade ?? 1} />,
      )}

      <fieldset className="flex flex-col gap-1.5 text-sm md:col-span-2">
        <legend className="mb-1.5 font-medium text-texto-2">Status (RSVP)</legend>
        <div className="flex flex-wrap gap-2">
          {STATUS_CONVIDADO.map((s) => (
            <label key={s} className="flex cursor-pointer items-center gap-2 rounded-full border border-borda px-3 py-1.5 has-checked:border-accent has-checked:bg-accent-suave">
              <input type="radio" name="status" value={s} defaultChecked={(v?.status ?? convidado?.status ?? "PENDENTE") === s} className="accent-accent" />
              {INFO_STATUS[s].rotulo}
            </label>
          ))}
        </div>
        {erros.status && <span className="text-xs text-vencido">{erros.status}</span>}
      </fieldset>

      {campo("mesa", "Mesa (opcional)", <input {...attrs("mesa")} autoComplete="off" maxLength={LIMITES.mesa} defaultValue={v?.mesa ?? convidado?.mesa ?? ""} placeholder="Ex.: 12" />)}
      <label className="flex items-center gap-2 self-end pb-2.5 text-sm text-texto-2">
        <input type="checkbox" name="presente" defaultChecked={v?.presente ?? convidado?.presente ?? false} className="size-4 accent-accent" />
        Presente (check-in no dia)
      </label>
      {campo(
        "observacao",
        "Observação (opcional)",
        <textarea {...attrs("observacao")} rows={2} maxLength={LIMITES.observacao} defaultValue={v?.observacao ?? convidado?.observacao ?? ""} placeholder="Ex.: restrição alimentar, criança de colo…" />,
        "md:col-span-2",
      )}

      {erros._form && (
        <p role="alert" className="text-sm text-vencido md:col-span-2">
          {erros._form}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 md:col-span-2">
        <button type="submit" disabled={ocupado} className="rounded-[10px] bg-accent px-4 py-2.5 text-sm font-medium text-sobre-accent hover:bg-accent-forte disabled:opacity-60">
          {salvando ? "Salvando…" : convidado ? "Salvar" : "Adicionar"}
        </button>
        <button type="button" onClick={aoTerminar} disabled={ocupado} className="rounded-[10px] border border-borda px-4 py-2.5 text-sm font-medium text-texto-2 hover:bg-hover disabled:opacity-60">
          Cancelar
        </button>
        {convidado && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => {
              if (window.confirm(`Remover "${convidado.nome}" da lista de convidados?`)) {
                iniciarRemocao(async () => {
                  await excluirConvidado(convidado.id);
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
