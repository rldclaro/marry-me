"use client";
// Lista de convidados (nome, grupo, pessoas, status RSVP) com + Convidado e edição no lugar da linha.
import { useCallback, useState } from "react";
import { INFO_STATUS } from "@/lib/convidados/status";
import { FormConvidado, type ConvidadoItem } from "./form-convidado";

function Linha({ c, aoEditar }: { c: ConvidadoItem; aoEditar: () => void }) {
  const detalhes = [c.grupo, `${c.quantidade} ${c.quantidade === 1 ? "pessoa" : "pessoas"}`, c.mesa && `mesa ${c.mesa}`].filter(Boolean).join(" · ");
  return (
    <li className="border-t border-divisor first:border-t-0">
      <button type="button" onClick={aoEditar} className="flex w-full items-center justify-between gap-3 py-3 text-left">
        <span className="min-w-0">
          <span className="sr-only">Editar </span>
          <span className="block truncate text-sm font-semibold">{c.nome}</span>
          <span className="block truncate text-xs text-suave">{detalhes}</span>
        </span>
        <span className="flex flex-none items-center gap-1.5">
          {c.presente && <span className="rounded-full bg-accent-suave px-2.5 py-[3px] text-[11px] font-semibold text-accent-texto">Presente</span>}
          <span className={`rounded-full px-2.5 py-[3px] text-[11px] font-semibold ${INFO_STATUS[c.status].selo}`}>{INFO_STATUS[c.status].rotulo}</span>
        </span>
      </button>
    </li>
  );
}

export function ListaConvidados({ convidados, grupos }: { convidados: ConvidadoItem[]; grupos: readonly string[] }) {
  /** "novo" = formulário de novo convidado aberto; id = convidado em edição. */
  const [editando, setEditando] = useState<string | null>(null);
  const fechar = useCallback(() => setEditando(null), []);

  return (
    <section aria-labelledby="lista-convidados" className="flex flex-col gap-3.5">
      <div className="mt-0.5 flex items-center justify-between">
        <h2 id="lista-convidados" className="text-[15px] font-bold">
          Lista
        </h2>
        <button
          type="button"
          onClick={() => setEditando("novo")}
          aria-expanded={editando === "novo"}
          className="rounded-[10px] bg-accent px-3.5 py-2 text-[13px] font-medium text-sobre-accent hover:bg-accent-forte"
        >
          + Convidado
        </button>
      </div>

      {editando === "novo" && <FormConvidado convidado={null} grupos={grupos} aoTerminar={fechar} />}

      {convidados.length === 0 ? (
        editando !== "novo" && (
          <div className="rounded-2xl border border-dashed border-borda bg-superficie p-8 text-center">
            <p className="font-medium">Nenhum convidado ainda.</p>
            <p className="mt-1 text-sm text-suave">Adicione um a um com “+ Convidado” ou importe a planilha em CSV.</p>
          </div>
        )
      ) : (
        <ul className="rounded-2xl border border-borda bg-superficie px-4 py-1">
          {convidados.map((c) =>
            editando === c.id ? (
              <li key={c.id} className="border-t border-divisor py-3 first:border-t-0">
                <FormConvidado convidado={c} grupos={grupos} aoTerminar={fechar} />
              </li>
            ) : (
              <Linha key={c.id} c={c} aoEditar={() => setEditando(c.id)} />
            ),
          )}
        </ul>
      )}
    </section>
  );
}
