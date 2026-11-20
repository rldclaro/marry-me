"use client";
// Seção "Inclusos" do detalhe do contrato: o que o fornecedor inclui. Cada item pode cobrir uma Necessidade.
import Link from "next/link";
import { useActionState, useCallback, useEffect, useId, useState, useTransition } from "react";
import { excluirIncluso, salvarIncluso, type EstadoInclusoForm } from "@/app/(app)/contratos/inclusos-actions";
import { CATEGORIAS, INFO_CATEGORIA, type CategoriaContrato } from "@/lib/contratos/categorias";
import { LIMITES_NECESSIDADE } from "@/lib/necessidades/formulario";

const ESTILO_INPUT =
  "w-full rounded-[10px] border border-borda bg-superficie px-3 py-2.5 text-base outline-none focus:border-accent aria-invalid:border-vencido md:text-sm";

export type InclusoItem = {
  id: string;
  descricao: string;
  categoria: CategoriaContrato | null;
  quantidade: number | null;
  necessidadeId: string | null;
  necessidade: { nome: string } | null;
};

/** Opção do seletor "Cobre a necessidade": `coberta` = já coberta por algum item (deste ou de outro contrato). */
export type OpcaoNecessidade = { id: string; nome: string; coberta: boolean };

function FormIncluso({ contratoId, item, categoriaPadrao, opcoes, aoTerminar }: {
  contratoId: string;
  item: InclusoItem | null;
  categoriaPadrao: CategoriaContrato;
  opcoes: OpcaoNecessidade[];
  aoTerminar: () => void;
}) {
  const [estado, acao, salvando] = useActionState<EstadoInclusoForm, FormData>(
    salvarIncluso.bind(null, contratoId, item?.id ?? null),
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
  const abertas = opcoes.filter((o) => !o.coberta || o.id === item?.necessidadeId);
  const cobertas = opcoes.filter((o) => o.coberta && o.id !== item?.necessidadeId);

  return (
    <form
      action={acao}
      noValidate
      aria-label={item ? `Editar incluso: ${item.descricao}` : "Novo item incluso"}
      className="grid gap-3 rounded-2xl border border-borda bg-superficie p-4 md:grid-cols-[1fr_8rem]"
      onKeyDown={(e) => {
        if (e.key === "Escape") aoTerminar();
      }}
    >
      <div className="flex flex-col gap-1.5 text-sm">
        <label htmlFor={`${id}-descricao`} className="font-medium text-texto-2">
          O que está incluso
        </label>
        <input
          id={`${id}-descricao`}
          name="descricao"
          autoFocus
          autoComplete="off"
          maxLength={LIMITES_NECESSIDADE.descricao}
          defaultValue={v?.descricao ?? item?.descricao ?? ""}
          placeholder="Ex.: Mesas e cadeiras para 150 pessoas"
          aria-invalid={erros.descricao ? true : undefined}
          className={ESTILO_INPUT}
        />
        {erros.descricao && <span className="text-xs text-vencido">{erros.descricao}</span>}
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        <label htmlFor={`${id}-quantidade`} className="font-medium text-texto-2">
          Qtd. (opcional)
        </label>
        <input
          id={`${id}-quantidade`}
          name="quantidade"
          type="number"
          inputMode="numeric"
          min={1}
          max={LIMITES_NECESSIDADE.quantidadeMax}
          defaultValue={v?.quantidade ?? item?.quantidade ?? ""}
          aria-invalid={erros.quantidade ? true : undefined}
          className={ESTILO_INPUT}
        />
        {erros.quantidade && <span className="text-xs text-vencido">{erros.quantidade}</span>}
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        <label htmlFor={`${id}-necessidade`} className="font-medium text-texto-2">
          Cobre a necessidade (opcional)
        </label>
        <select id={`${id}-necessidade`} name="necessidadeId" defaultValue={v?.necessidadeId ?? item?.necessidadeId ?? ""} className={ESTILO_INPUT}>
          <option value="">Nenhuma</option>
          {abertas.length > 0 && (
            <optgroup label="Em aberto">
              {abertas.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </optgroup>
          )}
          {cobertas.length > 0 && (
            <optgroup label="Já cobertas">
              {cobertas.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {erros.necessidadeId && <span className="text-xs text-vencido">{erros.necessidadeId}</span>}
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        <label htmlFor={`${id}-categoria`} className="font-medium text-texto-2">
          Categoria
        </label>
        <select id={`${id}-categoria`} name="categoria" defaultValue={v?.categoria ?? item?.categoria ?? categoriaPadrao} className={ESTILO_INPUT}>
          <option value="">Sem categoria</option>
          {CATEGORIAS.map((c) => (
            <option key={c} value={c}>
              {INFO_CATEGORIA[c].rotulo}
            </option>
          ))}
        </select>
      </div>

      {erros._form && (
        <p role="alert" className="text-sm text-vencido md:col-span-2">
          {erros._form}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2 md:col-span-2">
        <button type="submit" disabled={ocupado} className="rounded-[10px] bg-accent px-4 py-2.5 text-sm font-medium text-sobre-accent hover:bg-accent-forte disabled:opacity-60">
          {salvando ? "Salvando…" : item ? "Salvar" : "Adicionar"}
        </button>
        <button type="button" onClick={aoTerminar} disabled={ocupado} className="rounded-[10px] border border-borda px-4 py-2.5 text-sm font-medium text-texto-2 hover:bg-hover disabled:opacity-60">
          Cancelar
        </button>
        {item && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => {
              if (window.confirm(`Remover "${item.descricao}" dos inclusos?`)) {
                iniciarRemocao(async () => {
                  await excluirIncluso(item.id);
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

export function Inclusos({ contratoId, categoriaContrato, itens, opcoes }: {
  contratoId: string;
  categoriaContrato: CategoriaContrato;
  itens: InclusoItem[];
  opcoes: OpcaoNecessidade[];
}) {
  const [editando, setEditando] = useState<string | null>(null);
  const fechar = useCallback(() => setEditando(null), []);
  const form = (item: InclusoItem | null) => (
    <FormIncluso contratoId={contratoId} item={item} categoriaPadrao={categoriaContrato} opcoes={opcoes} aoTerminar={fechar} />
  );

  return (
    <section aria-labelledby="inclusos" className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="inclusos" className="text-[15px] font-bold">
          Inclusos <span className="font-normal text-suave">({itens.length})</span>
        </h2>
        <button
          type="button"
          onClick={() => setEditando("novo")}
          aria-expanded={editando === "novo"}
          className="rounded-[10px] bg-accent px-3.5 py-2 text-[13px] font-medium text-sobre-accent hover:bg-accent-forte"
        >
          + Incluso
        </button>
      </div>

      {editando === "novo" && <div className="mb-3">{form(null)}</div>}

      {itens.length === 0 ? (
        editando !== "novo" && (
          <p className="rounded-[14px] border border-borda bg-superficie px-4 py-3 text-sm text-suave">
            Liste o que este fornecedor inclui (ex.: mesas, som, bolo). Vinculando a uma{" "}
            <Link href="/necessidades" className="underline hover:text-texto">
              necessidade
            </Link>
            , ela passa a contar como coberta.
          </p>
        )
      ) : (
        <ul className="rounded-2xl border border-borda bg-superficie px-4 py-1">
          {itens.map((i) =>
            editando === i.id ? (
              <li key={i.id} className="border-t border-divisor py-3 first:border-t-0">
                {form(i)}
              </li>
            ) : (
              <li key={i.id} className="border-t border-divisor first:border-t-0">
                <button type="button" onClick={() => setEditando(i.id)} className="flex w-full items-center justify-between gap-3 py-3 text-left">
                  <span className="min-w-0">
                    <span className="sr-only">Editar </span>
                    <span className="block text-sm font-semibold">
                      {i.descricao}
                      {i.quantidade !== null && <span className="font-normal text-suave"> · {i.quantidade}</span>}
                    </span>
                    {i.categoria && <span className="block text-xs text-suave">{INFO_CATEGORIA[i.categoria].rotulo}</span>}
                  </span>
                  {i.necessidade && (
                    <span className="flex-none rounded-full bg-pago-suave px-2.5 py-[3px] text-[11px] font-semibold text-pago">Cobre: {i.necessidade.nome}</span>
                  )}
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </section>
  );
}
