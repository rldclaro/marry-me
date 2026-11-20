// Números da tela de Convidados (puros, com Decimal).
//
// Quem conta no custo: pendentes + confirmados. RECUSADOS ficam fora de tudo (não vêm à festa).
//   custo por pessoa      = custo total ÷ pessoas previstas (pendentes + confirmados)  → principal
//   custo por confirmado  = custo total ÷ pessoas confirmadas                          → secundário
//   custo do grupo        = custo total × pessoas previstas do grupo ÷ pessoas previstas
// O custo do grupo é calculado em precisão cheia e só arredondado no fim (centavos, meio para cima),
// o que equivale a custoPorPessoa × pessoas do grupo sem acumular o arredondamento do valor por pessoa.
import Decimal from "decimal.js";
import { normalizarTexto, type StatusConvidado } from "./status.ts";

export type ConvidadoParaCalculo = { grupo: string; quantidade: number; status: StatusConvidado };

export type GrupoCusto = {
  grupo: string;
  /** Pessoas previstas do grupo (sem recusados). */
  pessoas: number;
  confirmados: number;
  /** null quando não há pessoas previstas (sem divisão por zero). */
  valor: Decimal | null;
  /** 0–1, em relação ao maior grupo (largura da barra). */
  proporcao: number;
};

export type ResumoConvidados = {
  /** Linhas cadastradas (uma linha pode ter várias pessoas), inclusive recusadas. */
  convites: number;
  /** Pessoas PREVISTAS = pendentes + confirmados (recusados não entram). */
  pessoas: number;
  confirmados: number;
  pendentes: number;
  recusados: number;
  custoTotal: Decimal;
  /** Principal (planejamento): custo total ÷ pessoas previstas. null com 0 pessoas. */
  custoPorPessoa: Decimal | null;
  /** Secundário: custo total ÷ pessoas CONFIRMADAS. null com 0 confirmados. */
  custoPorConfirmado: Decimal | null;
  /** Do maior para o menor (em pessoas previstas). Grupos só com recusados não aparecem. */
  grupos: GrupoCusto[];
};

const centavos = (d: Decimal) => d.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

/** a ÷ b, ou null se b = 0. */
export function dividir(a: Decimal.Value, b: number): Decimal | null {
  return b > 0 ? centavos(new Decimal(a).div(b)) : null;
}

export function resumirConvidados(convidados: ReadonlyArray<ConvidadoParaCalculo>, custoTotal: Decimal.Value): ResumoConvidados {
  const total = new Decimal(custoTotal);
  const soma = (s: StatusConvidado) => convidados.reduce((n, c) => (c.status === s ? n + c.quantidade : n), 0);
  const confirmados = soma("CONFIRMADO");
  const pendentes = soma("PENDENTE");
  const pessoas = confirmados + pendentes;

  // Agrupa sem diferenciar maiúsculas/acentos ("Família" = "familia"); mostra o 1º nome escrito.
  const porChave = new Map<string, { grupo: string; pessoas: number; confirmados: number }>();
  for (const c of convidados) {
    if (c.status === "RECUSADO") continue;
    const nomeGrupo = c.grupo.trim().replace(/\s+/g, " ");
    const chave = normalizarTexto(nomeGrupo);
    const g = porChave.get(chave) ?? { grupo: nomeGrupo, pessoas: 0, confirmados: 0 };
    g.pessoas += c.quantidade;
    if (c.status === "CONFIRMADO") g.confirmados += c.quantidade;
    porChave.set(chave, g);
  }
  const maior = Math.max(0, ...[...porChave.values()].map((g) => g.pessoas));
  const grupos = [...porChave.values()]
    .map((g) => ({
      ...g,
      valor: pessoas > 0 ? centavos(total.times(g.pessoas).div(pessoas)) : null,
      proporcao: maior > 0 ? g.pessoas / maior : 0,
    }))
    .sort((a, b) => b.pessoas - a.pessoas || a.grupo.localeCompare(b.grupo, "pt-BR"));

  return {
    convites: convidados.length,
    pessoas,
    confirmados,
    pendentes,
    recusados: soma("RECUSADO"),
    custoTotal: total,
    custoPorPessoa: dividir(total, pessoas),
    custoPorConfirmado: dividir(total, confirmados),
    grupos,
  };
}
