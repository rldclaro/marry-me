"use client";
// Tela do checklist — docs/mockups/checklist.html.
// Progresso geral, filtro por fase, "esconder concluídas", tarefas agrupadas por fase e + Tarefa.
// Marcar/desmarcar é otimista: a caixinha muda na hora e o servidor confirma em seguida.
import { useCallback, useOptimistic, useState, useTransition } from "react";
import { alternarTarefa } from "@/app/(app)/checklist/actions";
import { FASES, INFO_FASE, type Fase } from "@/lib/checklist/fases";
import { agruparPorFase, aplicarFiltro, calcularProgresso, type TarefaItem } from "@/lib/checklist/progresso";
import { CartaoProgresso } from "./cartao-progresso";
import { FormTarefa } from "./form-tarefa";

type Marcacao = { id: string; concluida: boolean };

function Chip({ ativo, agora, onClick, children }: { ativo: boolean; agora?: boolean; onClick: () => void; children: React.ReactNode }) {
  const estilo = ativo
    ? "border-texto bg-texto text-fundo"
    : agora
      ? "border-accent bg-superficie text-accent-texto"
      : "border-borda bg-superficie text-texto-2 hover:bg-hover";
  return (
    <button type="button" aria-pressed={ativo} onClick={onClick} className={`flex-none rounded-full border px-3.5 py-[7px] text-[13px] whitespace-nowrap ${estilo}`}>
      {children}
    </button>
  );
}

function Caixa({ marcada }: { marcada: boolean }) {
  return marcada ? (
    <span aria-hidden="true" className="flex size-[22px] flex-none items-center justify-center rounded-[7px] bg-accent text-sobre-accent">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12l5 5 9-9" />
      </svg>
    </span>
  ) : (
    <span aria-hidden="true" className="size-[22px] flex-none rounded-[7px] border-[1.8px] border-suave/60" />
  );
}

function LinhaTarefa({ tarefa, aoMarcar, aoEditar }: { tarefa: TarefaItem; aoMarcar: () => void; aoEditar: () => void }) {
  return (
    <li className="flex items-center gap-2 border-t border-divisor">
      <button
        type="button"
        role="checkbox"
        aria-checked={tarefa.concluida}
        onClick={aoMarcar}
        className="flex min-w-0 flex-1 items-center gap-3 py-[11px] text-left"
      >
        <Caixa marcada={tarefa.concluida} />
        <span className={tarefa.concluida ? "text-sm text-suave line-through" : "text-sm text-texto"}>{tarefa.titulo}</span>
      </button>
      <button
        type="button"
        onClick={aoEditar}
        aria-label={`Editar: ${tarefa.titulo}`}
        className="flex size-9 flex-none items-center justify-center rounded-lg text-suave hover:bg-hover hover:text-texto"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20h4L19 9l-4-4L4 16v4z" />
          <path d="M14 6l4 4" />
        </svg>
      </button>
    </li>
  );
}

export function Checklist({ tarefas, faseAgora }: { tarefas: TarefaItem[]; faseAgora: Fase | null }) {
  const [lista, aplicarMarcacao] = useOptimistic(tarefas, (atual: TarefaItem[], m: Marcacao) =>
    atual.map((t) => (t.id === m.id ? { ...t, concluida: m.concluida } : t)),
  );
  const [, iniciar] = useTransition();
  const [fase, setFase] = useState<Fase | null>(null);
  const [esconder, setEsconder] = useState(false);
  /** "nova" = formulário de nova tarefa aberto; id = tarefa em edição. */
  const [editando, setEditando] = useState<string | null>(null);
  const fechar = useCallback(() => setEditando(null), []);

  const progresso = calcularProgresso(lista);
  const grupos = aplicarFiltro(agruparPorFase(lista), { fase, esconderConcluidas: esconder });

  const marcar = (t: TarefaItem) =>
    iniciar(async () => {
      aplicarMarcacao({ id: t.id, concluida: !t.concluida });
      await alternarTarefa(t.id, !t.concluida);
    });

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <CartaoProgresso progresso={progresso} />

      <div role="group" aria-label="Filtrar por fase" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        <Chip ativo={fase === null} onClick={() => setFase(null)}>
          Todas
        </Chip>
        {FASES.map((f) => (
          <Chip key={f} ativo={fase === f} agora={f === faseAgora} onClick={() => setFase(fase === f ? null : f)}>
            {INFO_FASE[f].chip}
            {f === faseAgora && " · agora"}
          </Chip>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-[13px] text-suave">
          <input type="checkbox" checked={esconder} onChange={(e) => setEsconder(e.target.checked)} className="size-4 accent-accent" />
          Esconder concluídas
        </label>
        <button
          type="button"
          onClick={() => setEditando("nova")}
          aria-expanded={editando === "nova"}
          className="rounded-[10px] bg-accent px-3.5 py-[9px] text-[13px] font-medium text-sobre-accent hover:bg-accent-forte"
        >
          + Tarefa
        </button>
      </div>

      {editando === "nova" && <FormTarefa tarefa={null} faseInicial={fase ?? faseAgora ?? FASES[0]} aoTerminar={fechar} />}

      {lista.length === 0 && editando !== "nova" && (
        <div className="rounded-2xl border border-dashed border-borda bg-superficie p-8 text-center">
          <p className="font-medium">Nenhuma tarefa ainda.</p>
          <p className="mt-1 text-sm text-suave">Use “+ Tarefa” para montar o checklist do casamento.</p>
        </div>
      )}

      {grupos.map((g) => (
        <section key={g.fase} aria-labelledby={`fase-${g.fase}`}>
          <div className="mb-0.5 flex items-baseline justify-between gap-3">
            <h2 id={`fase-${g.fase}`} className="text-[13px] font-bold">
              {INFO_FASE[g.fase].titulo}
            </h2>
            <span className={`text-xs tabular-nums ${g.completa ? "text-pago" : "text-suave"}`}>
              {g.concluidas}/{g.total}
              {g.completa && " · concluído"}
            </span>
          </div>
          {g.visiveis.length > 0 ? (
            <ul>
              {g.visiveis.map((t) =>
                editando === t.id ? (
                  <li key={t.id} className="border-t border-divisor py-2">
                    <FormTarefa tarefa={t} faseInicial={t.fase} aoTerminar={fechar} />
                  </li>
                ) : (
                  <LinhaTarefa key={t.id} tarefa={t} aoMarcar={() => marcar(t)} aoEditar={() => setEditando(t.id)} />
                ),
              )}
            </ul>
          ) : (
            <p className="border-t border-divisor py-[11px] text-sm text-suave">
              {g.total === 0 ? "Nenhuma tarefa nesta fase." : "Todas as tarefas desta fase foram concluídas."}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
