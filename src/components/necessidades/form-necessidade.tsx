"use client";
// Formulário de necessidade (criar ou editar): nome + categoria opcional. Editar também permite remover.
import { useActionState, useEffect, useId, useTransition } from "react";
import { excluirNecessidade, salvarNecessidade, type EstadoNecessidadeForm } from "@/app/(app)/necessidades/actions";
import { CATEGORIAS, INFO_CATEGORIA } from "@/lib/contratos/categorias";
import { LIMITES_NECESSIDADE } from "@/lib/necessidades/formulario";
import type { NecessidadeItem } from "@/lib/necessidades/progresso";

const ESTILO_INPUT =
  "w-full rounded-[10px] border border-borda bg-superficie px-3 py-2.5 text-base outline-none focus:border-accent aria-invalid:border-vencido md:text-sm";

export function FormNecessidade({ necessidade, aoTerminar }: { necessidade: NecessidadeItem | null; aoTerminar: () => void }) {
  const [estado, acao, salvando] = useActionState<EstadoNecessidadeForm, FormData>(
    salvarNecessidade.bind(null, necessidade?.id ?? null),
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

  return (
    <form
      action={acao}
      noValidate
      aria-label={necessidade ? `Editar necessidade: ${necessidade.nome}` : "Nova necessidade"}
      className="grid gap-3 rounded-2xl border border-borda bg-superficie p-4 md:grid-cols-2"
      onKeyDown={(e) => {
        if (e.key === "Escape") aoTerminar();
      }}
    >
      <div className="flex flex-col gap-1.5 text-sm">
        <label htmlFor={`${id}-nome`} className="font-medium text-texto-2">
          Necessidade
        </label>
        <input
          id={`${id}-nome`}
          name="nome"
          autoFocus
          autoComplete="off"
          maxLength={LIMITES_NECESSIDADE.nome}
          defaultValue={v?.nome ?? necessidade?.nome ?? ""}
          placeholder="Ex.: Gerador de energia"
          aria-invalid={erros.nome ? true : undefined}
          className={ESTILO_INPUT}
        />
        {erros.nome && <span className="text-xs text-vencido">{erros.nome}</span>}
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        <label htmlFor={`${id}-categoria`} className="font-medium text-texto-2">
          Categoria (opcional)
        </label>
        <select id={`${id}-categoria`} name="categoria" defaultValue={v?.categoria ?? necessidade?.categoria ?? ""} className={ESTILO_INPUT}>
          <option value="">Sem categoria</option>
          {CATEGORIAS.map((c) => (
            <option key={c} value={c}>
              {INFO_CATEGORIA[c].rotulo}
            </option>
          ))}
        </select>
        {erros.categoria && <span className="text-xs text-vencido">{erros.categoria}</span>}
      </div>

      {necessidade && necessidade.fornecedores.length > 0 && (
        <p className="text-xs text-suave md:col-span-2">
          Coberta por um item incluso. Para voltar a “em aberto”, remova o vínculo no contrato ({necessidade.fornecedores.map((f) => f.fornecedor).join(", ")}).
        </p>
      )}
      {erros._form && (
        <p role="alert" className="text-sm text-vencido md:col-span-2">
          {erros._form}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 md:col-span-2">
        <button type="submit" disabled={ocupado} className="rounded-[10px] bg-accent px-4 py-2.5 text-sm font-medium text-sobre-accent hover:bg-accent-forte disabled:opacity-60">
          {salvando ? "Salvando…" : necessidade ? "Salvar" : "Adicionar"}
        </button>
        <button type="button" onClick={aoTerminar} disabled={ocupado} className="rounded-[10px] border border-borda px-4 py-2.5 text-sm font-medium text-texto-2 hover:bg-hover disabled:opacity-60">
          Cancelar
        </button>
        {necessidade && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => {
              const aviso = necessidade.fornecedores.length > 0 ? " Os itens inclusos continuam no contrato, só perdem o vínculo." : "";
              if (window.confirm(`Remover a necessidade "${necessidade.nome}"?${aviso}`)) {
                iniciarRemocao(async () => {
                  await excluirNecessidade(necessidade.id);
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
