"use client";
// Splash "Marry Me" — docs/mockups/splash.html (spec §7).
//
// - Dois estados: só a marca (cadastro incompleto) ou monograma com os primeiros nomes do casal.
// - Barra REAL: avança conforme marcos de carregamento que de fato acontecem (ver src/lib/splash.ts).
// - Fica no layout do PAINEL: aparece quando o painel monta — depois do login (login → splash →
//   Visão Geral) ou ao abrir o app já logado. Navegar entre telas do painel não repete; F5 e
//   voltar/avançar também não. Mesma lógica no celular e no desktop.
// - Sai quando tudo carregou e passou o tempo mínimo (~2,5 s desde que apareceu); teto de 4 s; e,
//   sem JS, a trava em CSS (.mm-splash) esconde sozinha.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ATRIBUTO_PULAR, EVENTO_PAGINA_PRONTA, MAXIMO_MS, MINIMO_MS, MONOGRAMA, ajustarMonograma, calcularProgresso,
  decorridoDesdeASplash, deveMostrarNaMontagem, inicioDaSplashNoCarregamento, larguraEstimadaPorPx, msAteSair,
  type EstadoSplash, type EtapaCarregamento,
} from "@/lib/splash";
import { useMontadoNaHidratacao } from "./sinais";

const DURACAO_SAIDA_MS = 500;

// useLayoutEffect no navegador; no servidor não roda (evita aviso no SSR).
const useLayoutEffectSeguro = typeof window === "undefined" ? useEffect : useLayoutEffect;

function Aliancas() {
  return (
    <svg width="32" height="20" viewBox="0 0 40 24" fill="none" aria-hidden="true">
      <circle cx="15" cy="14" r="8.5" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="25" cy="14" r="8.5" stroke="currentColor" strokeWidth="2.4" />
      <path d="M15 2 l3 3 -3 3 -3 -3 z" fill="currentColor" />
    </svg>
  );
}

function Monograma({ nome1, nome2, fontesProntas }: { nome1: string; nome2: string; fontesProntas: boolean }) {
  const caixa = useRef<HTMLDivElement>(null);
  const span1 = useRef<HTMLSpanElement>(null);
  // 1º: estimativa (igual no servidor e no navegador — sem "pulo" na hidratação).
  const [layout, setLayout] = useState(() =>
    ajustarMonograma(MONOGRAMA.larguraPadrao, larguraEstimadaPorPx(nome1), larguraEstimadaPorPx(nome2)),
  );

  // 2º: com a fonte carregada, mede o texto de verdade e recalcula (e de novo se a tela mudar).
  useLayoutEffectSeguro(() => {
    if (!fontesProntas || !caixa.current || !span1.current) return;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return;
    const familia = getComputedStyle(span1.current).fontFamily;
    ctx.font = `100px ${familia}`;
    const medir = () => {
      const largura = caixa.current?.clientWidth ?? MONOGRAMA.larguraPadrao;
      setLayout(ajustarMonograma(largura, ctx.measureText(nome1).width / 100, ctx.measureText(nome2).width / 100));
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [fontesProntas, nome1, nome2]);

  return (
    // Caixa externa: só mede o espaço disponível (base do auto-ajuste).
    // overflow-hidden aqui (no espaço disponível) é a última defesa; a caixa do conjunto não corta
    // os floreios da caligrafia que passam um pouco da largura medida.
    <div ref={caixa} className="flex w-[min(300px,82vw)] justify-center overflow-hidden">
      {/* Caixa do CONJUNTO: exatamente da largura dos dois nomes em cascata, centralizada —
          alinha o monograma com a barra e a marca. Os nomes mantêm a cascata dentro dela. */}
      <div
        data-monograma
        className="relative flex-none"
        style={{ width: layout.larguraConjunto, height: layout.altura }}
        aria-label={`${nome1} e ${nome2}`}
        role="img"
      >
        <span
          ref={span1}
          className="absolute font-script leading-none whitespace-nowrap text-creme"
          style={{ left: MONOGRAMA.recuo, top: MONOGRAMA.recuo, fontSize: layout.fonte }}
        >
          {nome1}
        </span>
        <span
          className="absolute font-script leading-none whitespace-nowrap text-dourado"
          style={{ left: layout.x2, top: layout.y2, fontSize: layout.fonte }}
        >
          {nome2}
        </span>
      </div>
    </div>
  );
}

function Barra({ progresso }: { progresso: number }) {
  return (
    <div className="flex flex-col items-center gap-3.5">
      <div
        role="progressbar"
        aria-label="Carregando o painel"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progresso}
        className="relative h-1.5 w-60 rounded-full bg-creme/15"
      >
        <div className="mm-barra absolute inset-y-0 left-0 rounded-full bg-dourado" style={{ width: `${progresso}%` }}>
          <div className="absolute -right-4 bottom-[calc(100%+5px)] text-dourado">
            <Aliancas />
          </div>
        </div>
      </div>
      <div className="text-xs tracking-[0.18em] text-creme/75 uppercase">preparando o grande dia</div>
    </div>
  );
}

function Marca() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-[18px]">
        <span className="h-px w-[34px] bg-dourado/55" />
        <span className="pl-[0.3em] font-serif text-2xl font-medium tracking-[0.3em] text-creme uppercase">Marry Me</span>
        <span className="h-px w-[34px] bg-dourado/55" />
      </div>
      <div className="font-serif text-base tracking-[0.03em] text-creme/80 italic">do sonho ao altar</div>
    </div>
  );
}

export function Splash({ estado }: { estado: EstadoSplash }) {
  const [fase, setFase] = useState<"visivel" | "saindo" | "oculto">("visivel");
  const [etapas, setEtapas] = useState<ReadonlySet<EtapaCarregamento>>(() => new Set(["html"]));
  const progresso = calcularProgresso(etapas);
  /** Instante (performance.now) em que esta splash apareceu — base do mínimo e do teto. */
  const inicio = useRef<number | null>(null);
  /** true = esta splash veio no HTML de um carregamento completo (está sendo hidratada). */
  const montagemInicial = useMontadoNaHidratacao();

  // Montagem: decide se mostra, marca o início e passa a ouvir o sinal de "dados" da página.
  // Layout effect: roda antes da pintura e antes dos efeitos da página (o sinal não se perde).
  useLayoutEffectSeguro(() => {
    const marcar = (e: EtapaCarregamento) => setEtapas((s) => (s.has(e) ? s : new Set(s).add(e)));

    // Montagem INICIAL = hidratando o HTML de um carregamento completo; senão é por NAVEGAÇÃO (ex.: após o login).
    const tipo = (performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
    document.documentElement.removeAttribute(ATRIBUTO_PULAR);
    if (!deveMostrarNaMontagem(montagemInicial, tipo)) {
      setFase("oculto");
      return;
    }
    // Início: no carregamento completo, a 1ª pintura (quando a splash apareceu); na navegação, agora.
    inicio.current = montagemInicial
      ? (inicioDaSplashNoCarregamento(performance) ?? performance.now())
      : performance.now();

    // Marco "dados": a página do painel avisa quando o conteúdo dela montou.
    const seqBase = window.__mmPaginaProntaSeq ?? 0;
    const aoFicarPronta = () => marcar("dados");
    window.addEventListener(EVENTO_PAGINA_PRONTA, aoFicarPronta);
    if ((window.__mmPaginaProntaSeq ?? 0) > seqBase) aoFicarPronta();

    const aoLerDocumento = () => marcar("documento");
    if (document.readyState !== "loading") aoLerDocumento();
    else document.addEventListener("DOMContentLoaded", aoLerDocumento, { once: true });

    let ativo = true;
    (document.fonts?.ready ?? Promise.resolve()).then(() => ativo && marcar("fontes"));
    marcar("app");

    return () => {
      ativo = false;
      window.removeEventListener(EVENTO_PAGINA_PRONTA, aoFicarPronta);
      document.removeEventListener("DOMContentLoaded", aoLerDocumento);
    };
  }, []);

  // Decide quando sair: completo + tempo mínimo (~2,5 s), ou o teto (nunca eterno).
  useEffect(() => {
    if (fase !== "visivel" || inicio.current === null) return;
    const decorrido = decorridoDesdeASplash(performance.now(), inicio.current);
    const t = setTimeout(() => setFase("saindo"), msAteSair(decorrido, progresso, MINIMO_MS, MAXIMO_MS));
    return () => clearTimeout(t);
  }, [fase, progresso]);

  useEffect(() => {
    if (fase !== "saindo") return;
    const t = setTimeout(() => setFase("oculto"), DURACAO_SAIDA_MS);
    return () => clearTimeout(t);
  }, [fase]);

  if (fase === "oculto") return null;

  return (
    <div
      className="mm-splash fixed inset-0 print:hidden z-50 flex flex-col items-center justify-between overflow-hidden bg-vinho px-4 pt-[27vh] pb-[16vh] font-sans text-creme"
      data-fase={fase}
      aria-hidden={fase === "saindo" ? true : undefined}
      role="status"
    >
      {estado.tipo === "monograma" ? (
        <>
          <div className="mm-subir flex flex-col items-center gap-[34px]">
            <Monograma nome1={estado.nome1} nome2={estado.nome2} fontesProntas={etapas.has("fontes")} />
            <Barra progresso={progresso} />
          </div>
          <div className="mm-subir">
            <Marca />
          </div>
        </>
      ) : (
        // Cadastro incompleto: só a marca + slogan (e a barra, que é o próprio carregamento).
        <div className="mm-subir my-auto flex flex-col items-center gap-14">
          <Marca />
          <Barra progresso={progresso} />
        </div>
      )}
    </div>
  );
}
