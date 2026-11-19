// Card "Progresso X / Y · Faltam N" — docs/mockups/checklist.html.
// Texto sempre em sobre-accent cheio (sem transparência): é o par testado para contraste AA.
import type { Progresso } from "@/lib/checklist/progresso";

export function CartaoProgresso({ progresso }: { progresso: Progresso }) {
  const { concluidas, total, faltam, percentual } = progresso;
  return (
    <section aria-label="Progresso do checklist" className="rounded-2xl bg-accent px-5 py-[18px] text-sobre-accent">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.1em] uppercase">Progresso</p>
          <p className="text-[30px] leading-[1.1] font-bold tabular-nums">
            {concluidas} / {total}
          </p>
          <p className="text-xs">{percentual}% concluído</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] tracking-[0.1em] uppercase">Faltam</p>
          <p className="text-[30px] leading-[1.1] font-bold tabular-nums">{faltam}</p>
          <p className="text-xs">{faltam === 1 ? "tarefa" : "tarefas"}</p>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label="Tarefas concluídas"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentual}
        className="mt-3.5 h-2 overflow-hidden rounded-full bg-sobre-accent/25"
      >
        <div className="h-full rounded-full bg-sobre-accent" style={{ width: `${percentual}%` }} />
      </div>
    </section>
  );
}
