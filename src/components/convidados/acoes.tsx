"use client";
// Ações do topo: Importar CSV (abre o painel de importação) e Exportar (página de impressão).
import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { importarCsv, type EstadoImportacao } from "@/app/(app)/convidados/actions";
import { MOTIVO_DUPLICADO } from "@/lib/convidados/duplicados";

const BOTAO =
  "flex flex-1 items-center justify-center gap-[7px] rounded-[10px] border border-borda bg-superficie p-[11px] text-[13px] font-medium text-texto hover:bg-hover";

const IconeImportar = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 15V3M8 7l4-4 4 4" />
    <path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
  </svg>
);
const IconeImprimir = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9V2h12v7" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5h20v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);

function ResumoImportacao({ estado }: { estado: NonNullable<EstadoImportacao> }) {
  if ("erro" in estado) {
    return (
      <p role="alert" className="rounded-[10px] bg-vencido-suave px-3 py-2 text-sm text-vencido">
        {estado.erro}
      </p>
    );
  }
  const { importados, ignoradas, duplicados, vazias } = estado;
  return (
    <div role="status" className="flex flex-col gap-2 rounded-[10px] bg-chip px-3 py-2.5 text-sm">
      <p>
        <span className="font-semibold text-pago">
          {importados} {importados === 1 ? "importado" : "importados"}
        </span>
        <span className="text-texto-2">
          {" · "}
          {ignoradas.length} {ignoradas.length === 1 ? "ignorado" : "ignorados"}
          {" · "}
          {duplicados.length} {duplicados.length === 1 ? "duplicado" : "duplicados"}
          {vazias > 0 && ` · ${vazias} ${vazias === 1 ? "linha vazia pulada" : "linhas vazias puladas"}`}
        </span>
      </p>
      <ListaDeLinhas titulo="Ignorados (inválidos)" itens={ignoradas.map((l) => ({ linha: l.linha, texto: l.motivo }))} />
      <ListaDeLinhas
        titulo="Duplicados (mesmo nome e grupo, não importados de novo)"
        itens={duplicados.map((d) => ({ linha: d.linha, texto: `${d.nome} · ${d.grupo}: ${MOTIVO_DUPLICADO[d.motivo]}` }))}
      />
    </div>
  );
}

function ListaDeLinhas({ titulo, itens }: { titulo: string; itens: { linha: number; texto: string }[] }) {
  if (itens.length === 0) return null;
  return (
    <div className="text-xs text-texto-2">
      <p className="font-semibold">{titulo}</p>
      <ul className="mt-0.5 flex flex-col gap-0.5">
        {itens.slice(0, 10).map((l) => (
          <li key={l.linha}>
            Linha {l.linha}: {l.texto}
          </li>
        ))}
        {itens.length > 10 && <li>… e mais {itens.length - 10}.</li>}
      </ul>
    </div>
  );
}

function PainelImportacao({ aoFechar }: { aoFechar: () => void }) {
  const [estado, acao, enviando] = useActionState<EstadoImportacao, FormData>(importarCsv, undefined);
  const id = useId();
  return (
    <section aria-label="Importar CSV" className="flex flex-col gap-3 rounded-2xl border border-borda bg-superficie p-4">
      <div className="text-sm text-texto-2">
        <p>
          Planilha em <strong>CSV</strong> com cabeçalho na primeira linha. Colunas: <code>nome</code>, <code>grupo</code>,{" "}
          <code>quantidade</code> (vazio = 1) e <code>status</code> (opcional: pendente, confirmado ou recusado).
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-chip px-3 py-2 text-xs">
          {"nome;grupo;quantidade;status\nFamília Silva;Pais da noiva;4;confirmado\nJoão & Marina;Amigos do casal;2;"}
        </pre>
        <p className="mt-1 text-xs text-suave">Vírgula ou ponto e vírgula. Os importados se somam aos que já existem; mesmo nome + grupo não é importado de novo.</p>
      </div>
      <form action={acao} className="flex flex-col gap-3">
        <label htmlFor={`${id}-arquivo`} className="sr-only">
          Arquivo CSV
        </label>
        <input
          id={`${id}-arquivo`}
          name="arquivo"
          type="file"
          accept=".csv,text/csv"
          required
          className="text-sm file:mr-3 file:rounded-lg file:border file:border-borda file:bg-superficie file:px-3 file:py-2 file:text-sm file:font-medium"
        />
        <div className="flex gap-2">
          <button type="submit" disabled={enviando} className="rounded-[10px] bg-accent px-4 py-2.5 text-sm font-medium text-sobre-accent hover:bg-accent-forte disabled:opacity-60">
            {enviando ? "Importando…" : "Importar"}
          </button>
          <button type="button" onClick={aoFechar} className="rounded-[10px] border border-borda px-4 py-2.5 text-sm font-medium text-texto-2 hover:bg-hover">
            Fechar
          </button>
        </div>
      </form>
      {estado && <ResumoImportacao estado={estado} />}
    </section>
  );
}

export function AcoesConvidados() {
  const [importando, setImportando] = useState(false);
  return (
    <>
      <div className="flex gap-2.5">
        <button type="button" onClick={() => setImportando((v) => !v)} aria-expanded={importando} className={BOTAO}>
          <IconeImportar />
          Importar CSV
        </button>
        <Link href="/convidados/imprimir" className={BOTAO}>
          <IconeImprimir />
          Exportar
        </Link>
      </div>
      {importando && <PainelImportacao aoFechar={() => setImportando(false)} />}
    </>
  );
}
