"use client";
// Tela de necessidades — docs/mockups/necessidades.html.
// Progresso (cobertas/total), filtros (Todas / Em aberto / Cobertas), seções "Em aberto" e "Cobertas".
import Link from "next/link";
import { useCallback, useState } from "react";
import { calcularProgressoNecessidades, secoes, type FiltroNecessidades, type NecessidadeItem } from "@/lib/necessidades/progresso";
import { FormNecessidade } from "./form-necessidade";

const FILTROS: { valor: FiltroNecessidades; rotulo: string }[] = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "abertas", rotulo: "Em aberto" },
  { valor: "cobertas", rotulo: "Cobertas" },
];

function Marcador({ coberta }: { coberta: boolean }) {
  return coberta ? (
    <span aria-hidden="true" className="flex size-[26px] flex-none items-center justify-center rounded-lg bg-pago-suave text-pago">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12l5 5 9-9" />
      </svg>
    </span>
  ) : (
    <span aria-hidden="true" className="flex size-[26px] flex-none items-center justify-center rounded-lg bg-avencer-suave text-avencer">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
    </span>
  );
}

function BotaoEditar({ nome, onClick }: { nome: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={`Editar: ${nome}`} className="flex size-9 flex-none items-center justify-center rounded-lg text-suave hover:bg-hover hover:text-texto">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 20h4L19 9l-4-4L4 16v4z" />
        <path d="M14 6l4 4" />
      </svg>
    </button>
  );
}

function Linha({ n, aoEditar }: { n: NecessidadeItem; aoEditar: () => void }) {
  const coberta = n.status === "COBERTO";
  return (
    <li className="flex items-center gap-3 border-t border-divisor py-3 first:border-t-0">
      <Marcador coberta={coberta} />
      <div className="min-w-0 flex-auto">
        <p className="text-sm font-semibold">
          {n.nome}
          <span className="sr-only">{coberta ? " (coberta)" : " (em aberto)"}</span>
        </p>
        <p className="text-xs text-suave">
          {coberta ? (
            <>
              Incluso:{" "}
              {n.fornecedores.map((f, i) => (
                <span key={f.id}>
                  {i > 0 && ", "}
                  <Link href={`/contratos/${f.id}`} className="hover:text-texto hover:underline">
                    {f.fornecedor}
                  </Link>
                </span>
              ))}
            </>
          ) : (
            "Ainda não contratado"
          )}
        </p>
      </div>
      {!coberta && (
        <Link href="/contratos/novo" className="flex-none text-xs font-semibold text-accent-texto hover:underline">
          Contratar
        </Link>
      )}
      <BotaoEditar nome={n.nome} onClick={aoEditar} />
    </li>
  );
}

function Secao({ titulo, cor, lista, editando, setEditando, fechar, vazio }: {
  titulo: string;
  cor: string;
  lista: NecessidadeItem[];
  editando: string | null;
  setEditando: (id: string) => void;
  fechar: () => void;
  vazio: string;
}) {
  return (
    <section aria-label={titulo}>
      <h2 className="mx-1 mt-0.5 mb-1 text-[13px] font-bold">
        {titulo} <span className={cor}>· {lista.length}</span>
      </h2>
      {lista.length === 0 ? (
        <p className="rounded-2xl border border-borda bg-superficie px-4 py-3 text-sm text-suave">{vazio}</p>
      ) : (
        <ul className="rounded-2xl border border-borda bg-superficie px-4 py-1">
          {lista.map((n) =>
            editando === n.id ? (
              <li key={n.id} className="border-t border-divisor py-3 first:border-t-0">
                <FormNecessidade necessidade={n} aoTerminar={fechar} />
              </li>
            ) : (
              <Linha key={n.id} n={n} aoEditar={() => setEditando(n.id)} />
            ),
          )}
        </ul>
      )}
    </section>
  );
}

export function Necessidades({ lista }: { lista: NecessidadeItem[] }) {
  const [filtro, setFiltro] = useState<FiltroNecessidades>("todas");
  /** "nova" = formulário de nova necessidade aberto; id = necessidade em edição. */
  const [editando, setEditando] = useState<string | null>(null);
  const fechar = useCallback(() => setEditando(null), []);
  const p = calcularProgressoNecessidades(lista);
  const s = secoes(lista, filtro);

  return (
    <div className="flex max-w-3xl flex-col gap-3.5">
      <section aria-label="Progresso das necessidades" className="rounded-2xl border border-borda bg-superficie p-4">
        <div className="mb-2.5 flex items-baseline justify-between gap-3">
          <span className="text-[15px] font-semibold tabular-nums">
            {p.cobertas} de {p.total} {p.cobertas === 1 ? "coberta" : "cobertas"}
          </span>
          <span className="text-[13px] text-avencer tabular-nums">{p.abertas} em aberto</span>
        </div>
        <div role="progressbar" aria-label="Necessidades cobertas" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.percentual} className="h-2 overflow-hidden rounded-full bg-divisor">
          <div className="h-full bg-pago" style={{ width: `${p.percentual}%` }} />
        </div>
      </section>

      <div className="flex items-center justify-between gap-3">
        <div role="group" aria-label="Filtrar necessidades" className="flex gap-2 overflow-x-auto">
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              aria-pressed={filtro === f.valor}
              onClick={() => setFiltro(f.valor)}
              className={`flex-none rounded-full border px-3.5 py-[7px] text-[13px] whitespace-nowrap ${
                filtro === f.valor ? "border-texto bg-texto text-fundo" : "border-borda bg-superficie text-texto-2 hover:bg-hover"
              }`}
            >
              {f.rotulo}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setEditando("nova")}
          aria-expanded={editando === "nova"}
          className="flex-none rounded-[10px] bg-accent px-3.5 py-2 text-[13px] font-medium text-sobre-accent hover:bg-accent-forte"
        >
          + Necessidade
        </button>
      </div>

      {editando === "nova" && <FormNecessidade necessidade={null} aoTerminar={fechar} />}

      {s.abertas && (
        <Secao titulo="Em aberto" cor="text-avencer" lista={s.abertas} editando={editando} setEditando={setEditando} fechar={fechar} vazio="Nenhuma lacuna: tudo o que foi listado está coberto." />
      )}
      {s.cobertas && (
        <Secao
          titulo="Cobertas"
          cor="text-pago"
          lista={s.cobertas}
          editando={editando}
          setEditando={setEditando}
          fechar={fechar}
          vazio="Nada coberto ainda. No detalhe de cada contrato, em “Inclusos”, vincule o que o fornecedor oferece."
        />
      )}

      <p className="py-0.5 text-center text-xs text-suave">💡 Veja o que já vem incluso antes de contratar à parte</p>
    </div>
  );
}
