// Splash "Marry Me" — lógica pura (estado, progresso real, tempo de saída, auto-ajuste do monograma).
// Spec §7 + docs/mockups/splash.html.
import { primeiroNome } from "./casal.ts";

// ── Estado ────────────────────────────────────────────────────────────────────────────────
export type EstadoSplash = { tipo: "marca" } | { tipo: "monograma"; nome1: string; nome2: string };

/** Casal cadastrado (os dois nomes) → monograma; senão (sem login, sem casamento…) → só a marca. */
export function estadoDoSplash(casamento: { nomeNoivo1: string; nomeNoivo2: string } | null | undefined): EstadoSplash {
  const nome1 = primeiroNome(casamento?.nomeNoivo1 ?? "");
  const nome2 = primeiroNome(casamento?.nomeNoivo2 ?? "");
  return nome1 && nome2 ? { tipo: "monograma", nome1, nome2 } : { tipo: "marca" };
}

// ── Progresso REAL: marcos de carregamento que de fato aconteceram ───────────────────────
export const ETAPAS = {
  html: 15, //      o HTML com a splash chegou e foi pintado
  documento: 20, // o documento terminou de ser lido (DOMContentLoaded)
  fontes: 20, //    as fontes (Great Vibes / Cormorant) carregaram
  app: 20, //       o JavaScript assumiu a página (hidratação / montagem do painel)
  dados: 25, //     o conteúdo da página (com os dados do casamento) chegou e montou — sinal da própria página
} as const;
export type EtapaCarregamento = keyof typeof ETAPAS;

export function calcularProgresso(concluidas: Iterable<EtapaCarregamento>): number {
  let total = 0;
  for (const e of new Set(concluidas)) total += ETAPAS[e] ?? 0;
  return Math.min(100, total);
}

// ── Quando mostrar: sempre que o app é ABERTO; não repete em F5 nem em voltar/avançar ──────
// (Antes era "uma vez por aba" via sessionStorage — no celular a aba vive dias, então a splash
//  praticamente nunca reaparecia. A regra por tipo de navegação é igual no celular e no desktop.)
export type TipoNavegacao = "navigate" | "reload" | "back_forward" | "prerender" | string | undefined;

export function deveMostrarSplash(tipo: TipoNavegacao): boolean {
  return tipo !== "reload" && tipo !== "back_forward";
}

export const ATRIBUTO_PULAR = "data-splash-pular";

/** Roda no <head>, ANTES da pintura: em F5/voltar marca o <html> e o CSS esconde a splash (sem piscar). */
export const SCRIPT_SPLASH_PULAR = `try{var n=performance.getEntriesByType("navigation")[0];if(n&&(n.type==="reload"||n.type==="back_forward"))document.documentElement.setAttribute(${JSON.stringify(ATRIBUTO_PULAR)},"")}catch(e){}`;

/**
 * Instante em que a splash APARECEU num carregamento completo: a primeira pintura de conteúdo
 * (First Contentful Paint), medida pelo próprio navegador — a splash é o primeiro conteúdo pintado.
 * Os tempos (mínimo/teto) contam daqui, não do início da navegação: servidor lento não "come" a exibição.
 * (Antes um <script> inline gravava esse instante; o React 19 avisa sobre <script> criado no cliente.)
 */
export function inicioDaSplashNoCarregamento(
  perf: Pick<Performance, "getEntriesByName" | "now"> | undefined,
): number | undefined {
  try {
    const fcp = perf?.getEntriesByName("first-contentful-paint")[0] ?? perf?.getEntriesByName("first-paint")[0];
    return fcp && Number.isFinite(fcp.startTime) ? fcp.startTime : undefined;
  } catch {
    return undefined;
  }
}

/**
 * A splash monta em dois momentos:
 *  - INICIAL: veio no HTML de um carregamento completo (abrir o app já logado) e está sendo
 *    hidratada → vale a regra do tipo de navegação (F5/voltar não mostram).
 *  - NAVEGAÇÃO: o painel montou depois de uma navegação interna (ex.: login → Visão Geral),
 *    com o app já hidratado → sempre mostra.
 */
export function deveMostrarNaMontagem(montagemInicial: boolean, tipo: TipoNavegacao): boolean {
  return !montagemInicial || deveMostrarSplash(tipo);
}

/** Evento disparado quando o conteúdo da página do painel terminou de chegar (marco "dados"). */
export const EVENTO_PAGINA_PRONTA = "mm:pagina-pronta";

/** Tempo decorrido desde que a splash apareceu (sem a medida, conta desde o início da navegação). */
export function decorridoDesdeASplash(agora: number, inicio: number | undefined): number {
  return typeof inicio === "number" && Number.isFinite(inicio) && inicio <= agora ? agora - inicio : agora;
}

// ── Quando sair ───────────────────────────────────────────────────────────────────────────
/** Tempo mínimo na tela, desde que a splash APARECEU (~2,5 s, a pedido do casal). */
export const MINIMO_MS = 2500;
/** Teto: mesmo que algo não carregue, a splash sai. Nunca loader eterno. */
export const MAXIMO_MS = 4000;

/** Quantos ms esperar até sair, dado o tempo decorrido e o progresso atual. */
export function msAteSair(decorridoMs: number, progresso: number, min = MINIMO_MS, max = MAXIMO_MS): number {
  const alvo = progresso >= 100 ? min : max;
  return Math.max(0, alvo - decorridoMs);
}

// ── Auto-ajuste do monograma ─────────────────────────────────────────────────────────────
/** Mockup: fonte 58px; recuo 8px; nome 2 começa no meio do nome 1 e desce ~1,07× a fonte. */
export const MONOGRAMA = { fonteBase: 58, fonteMinima: 12, recuo: 8, descida: 1.07, alturaLinha: 1.15, larguraPadrao: 252 } as const;

/** Largura média de um caractere da Great Vibes por px de fonte (estimativa sem medir). */
const LARGURA_MEDIA_CARACTERE = 0.47;

/** Largura estimada do nome, em px, para cada 1px de fonte. */
export function larguraEstimadaPorPx(nome: string): number {
  return Math.max(1, [...nome].length) * LARGURA_MEDIA_CARACTERE;
}

export interface LayoutMonograma {
  fonte: number;
  /** Posição horizontal do nome 2 (começa no meio do nome 1). */
  x2: number;
  y2: number;
  altura: number;
  /**
   * Largura do CONJUNTO (os dois nomes em cascata + recuo dos dois lados). A caixa com essa largura
   * é centralizada — assim o monograma fica alinhado com a barra e a marca, não encostado à esquerda.
   * Nunca passa da largura disponível.
   */
  larguraConjunto: number;
}

/**
 * Maior fonte (≤ base) em que as DUAS linhas cabem em `largura`:
 *   linha 1: recuo + a1·s           ≤ largura − recuo
 *   linha 2: recuo + a1·s/2 + a2·s  ≤ largura − recuo
 * onde a1, a2 = largura de cada nome por px de fonte (medida ou estimada).
 */
export function ajustarMonograma(largura: number, a1: number, a2: number, m = MONOGRAMA): LayoutMonograma {
  const util = Math.max(0, largura - 2 * m.recuo);
  const exigido = Math.max(a1, a1 / 2 + a2, 0.0001);
  const fonte = Math.max(m.fonteMinima, Math.min(m.fonteBase, Math.floor((util / exigido) * 10) / 10));
  const y2 = m.recuo + fonte * m.descida;
  const x2 = m.recuo + (a1 * fonte) / 2;
  const fimDoConteudo = Math.max(m.recuo + a1 * fonte, x2 + a2 * fonte);
  const larguraConjunto = Math.min(largura, Math.ceil(fimDoConteudo + m.recuo));
  return { fonte, x2, y2, altura: y2 + fonte * m.alturaLinha, larguraConjunto };
}
