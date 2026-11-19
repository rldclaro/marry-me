// Cálculos do checklist (puros): progresso geral, agrupamento por fase e filtros da tela.
import { FASES, type Fase } from "./fases.ts";

export type TarefaItem = { id: string; fase: Fase; titulo: string; concluida: boolean; ordem: number };

export type Progresso = { total: number; concluidas: number; faltam: number; percentual: number };

/** Percentual arredondado PARA BAIXO: só mostra 100% quando tudo foi concluído. */
export function calcularProgresso(tarefas: ReadonlyArray<{ concluida: boolean }>): Progresso {
  const total = tarefas.length;
  const concluidas = tarefas.filter((t) => t.concluida).length;
  return {
    total,
    concluidas,
    faltam: total - concluidas,
    percentual: total === 0 ? 0 : Math.floor((concluidas * 100) / total),
  };
}

export type GrupoFase = Progresso & { fase: Fase; completa: boolean; tarefas: TarefaItem[] };

/** Um grupo por fase (na ordem 12 meses → semana), com as tarefas ordenadas por `ordem`. */
export function agruparPorFase(tarefas: ReadonlyArray<TarefaItem>): GrupoFase[] {
  return FASES.map((fase) => {
    const daFase = tarefas
      .filter((t) => t.fase === fase)
      .sort((a, b) => a.ordem - b.ordem || a.titulo.localeCompare(b.titulo, "pt-BR"));
    const p = calcularProgresso(daFase);
    return { fase, ...p, completa: p.total > 0 && p.faltam === 0, tarefas: daFase };
  });
}

export type FiltroChecklist = { fase: Fase | null; esconderConcluidas: boolean };

export type GrupoVisivel = GrupoFase & { visiveis: TarefaItem[] };

/**
 * O que a tela mostra. O contador de cada fase (X/Y) continua contando TODAS as tarefas da fase:
 * o filtro só esconde linhas. Fases sem nenhuma tarefa somem (a não ser a fase filtrada).
 */
export function aplicarFiltro(grupos: ReadonlyArray<GrupoFase>, filtro: FiltroChecklist): GrupoVisivel[] {
  return grupos
    .filter((g) => (filtro.fase ? g.fase === filtro.fase : g.total > 0))
    .map((g) => ({ ...g, visiveis: filtro.esconderConcluidas ? g.tarefas.filter((t) => !t.concluida) : g.tarefas }));
}
