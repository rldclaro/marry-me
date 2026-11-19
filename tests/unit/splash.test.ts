// Splash — lógica pura: estado, progresso real, saída (nunca eterna) e auto-ajuste do monograma.
import { describe, expect, it } from "vitest";
import {
  ETAPAS, MAXIMO_MS, MINIMO_MS, MONOGRAMA, SCRIPT_SPLASH_PULAR, inicioDaSplashNoCarregamento, ajustarMonograma, calcularProgresso,
  decorridoDesdeASplash, deveMostrarSplash, estadoDoSplash, larguraEstimadaPorPx, msAteSair, type EtapaCarregamento,
} from "@/lib/splash";

describe("estado da splash", () => {
  it("casal cadastrado → monograma com o PRIMEIRO nome de cada um", () => {
    expect(estadoDoSplash({ nomeNoivo1: "Bárbara Souza", nomeNoivo2: "  Rildo Claro" })).toEqual({ tipo: "monograma", nome1: "Bárbara", nome2: "Rildo" });
  });

  it.each([[null], [undefined], [{ nomeNoivo1: "Bárbara", nomeNoivo2: " " }], [{ nomeNoivo1: "", nomeNoivo2: "Rildo" }]])(
    "cadastro incompleto (%j) → só a marca",
    (c) => {
      expect(estadoDoSplash(c)).toEqual({ tipo: "marca" });
    },
  );
});

describe("progresso real", () => {
  it("pesos somam 100 e só chega a 100 com TODAS as etapas", () => {
    const todas = Object.keys(ETAPAS) as EtapaCarregamento[];
    expect(calcularProgresso(todas)).toBe(100);
    for (const faltando of todas) expect(calcularProgresso(todas.filter((e) => e !== faltando))).toBeLessThan(100);
  });

  it("começa no HTML recebido e cresce conforme os marcos", () => {
    expect(calcularProgresso(["html"])).toBe(15);
    expect(calcularProgresso(["html", "documento", "app"])).toBe(55);
    expect(calcularProgresso(["html", "html"])).toBe(15); // repetição não conta 2x
  });

  it("sem os dados (evento load) não completa", () => {
    expect(calcularProgresso(["html", "documento", "fontes", "app"])).toBe(75);
  });
});

describe("quando sair (não bloqueia, nunca eterno)", () => {
  it("tudo carregado cedo → espera até o mínimo (~2,5 s)", () => {
    expect(msAteSair(300, 100)).toBe(MINIMO_MS - 300);
  });

  it("tudo carregado depois do mínimo → sai na hora", () => {
    expect(msAteSair(MINIMO_MS + 200, 100)).toBe(0);
  });

  it("ainda carregando → aguarda no máximo até o teto", () => {
    expect(msAteSair(1000, 75)).toBe(MAXIMO_MS - 1000);
    expect(msAteSair(MAXIMO_MS + 500, 15)).toBe(0);
  });

  it("mínimo ~2,5 s; teto finito e maior que o mínimo (a trava CSS de 6 s cobre os dois)", () => {
    expect(MINIMO_MS).toBe(2500);
    expect(MAXIMO_MS).toBeGreaterThan(MINIMO_MS);
    expect(MAXIMO_MS).toBeLessThan(6000);
  });
});

describe("quando mostrar (igual no celular e no desktop)", () => {
  it.each([
    ["navigate", true], // link, URL digitada, ícone na tela inicial do celular
    ["prerender", true],
    [undefined, true], // navegador sem Navigation Timing: mostra
    ["reload", false], // F5
    ["back_forward", false], // voltar/avançar
  ] as const)("navegação %s → mostra? %s", (tipo, esperado) => {
    expect(deveMostrarSplash(tipo)).toBe(esperado);
  });

  it("não depende de sessionStorage nem do aparelho (nada de userAgent/largura de tela)", () => {
    expect(SCRIPT_SPLASH_PULAR).not.toMatch(/sessionStorage|localStorage|userAgent|innerWidth|matchMedia/);
    expect(SCRIPT_SPLASH_PULAR).toMatch(/^try\{.*\}catch\(e\)\{\}$/);
    expect(SCRIPT_SPLASH_PULAR).toContain('"reload"');
    expect(SCRIPT_SPLASH_PULAR).toContain('"back_forward"');
  });

  it("o tempo conta a partir de quando a splash APARECEU (servidor lento não come o tempo de exibição)", () => {
    // Splash pintou aos 3.000 ms (servidor demorou); hidratou aos 3.400 ms → decorreram só 400 ms
    expect(decorridoDesdeASplash(3400, 3000)).toBe(400);
    expect(msAteSair(decorridoDesdeASplash(3400, 3000), 100)).toBe(MINIMO_MS - 400);
    // Sem a medida, cai no tempo desde o início da navegação (comportamento seguro)
    expect(decorridoDesdeASplash(3400, undefined)).toBe(3400);
    expect(decorridoDesdeASplash(3400, Number.NaN)).toBe(3400);
    expect(decorridoDesdeASplash(3400, 5000)).toBe(3400); // medida inválida (no futuro)
  });

  it("início no carregamento completo = 1ª pintura de conteúdo medida pelo navegador (sem <script> inline)", () => {
    const perf = (entradas: Record<string, number>) => ({
      now: () => 9999,
      getEntriesByName: (nome: string) => (nome in entradas ? [{ startTime: entradas[nome] }] : []) as unknown as PerformanceEntryList,
    });
    expect(inicioDaSplashNoCarregamento(perf({ "first-contentful-paint": 3000, "first-paint": 2900 }))).toBe(3000);
    expect(inicioDaSplashNoCarregamento(perf({ "first-paint": 2900 }))).toBe(2900); // navegador sem FCP
    expect(inicioDaSplashNoCarregamento(perf({}))).toBeUndefined(); // → a splash conta desde agora (mais tempo, nunca menos)
    expect(inicioDaSplashNoCarregamento(undefined)).toBeUndefined();
    expect(inicioDaSplashNoCarregamento({ now: () => 0, getEntriesByName: () => { throw new Error("x"); } })).toBeUndefined();
  });
});

describe("auto-ajuste do monograma", () => {
  const W = MONOGRAMA.larguraPadrao;
  const est = (n: string) => larguraEstimadaPorPx(n);
  const cabe = (largura: number, a1: number, a2: number) => {
    const l = ajustarMonograma(largura, a1, a2);
    const fim1 = MONOGRAMA.recuo + a1 * l.fonte;
    const fim2 = l.x2 + a2 * l.fonte;
    return { l, ok: fim1 <= largura - MONOGRAMA.recuo + 0.01 && fim2 <= largura - MONOGRAMA.recuo + 0.01 };
  };

  it("nomes curtos (Bárbara & Rildo) mantêm a fonte do mockup (58px)", () => {
    const { l, ok } = cabe(W, est("Bárbara"), est("Rildo"));
    expect(l.fonte).toBe(58);
    expect(ok).toBe(true);
  });

  it("nome 2 começa no meio do nome 1 e desce abaixo dele", () => {
    const a1 = est("Bárbara");
    const l = ajustarMonograma(W, a1, est("Rildo"));
    expect(l.x2).toBeCloseTo(MONOGRAMA.recuo + (a1 * l.fonte) / 2);
    expect(l.y2).toBeGreaterThan(MONOGRAMA.recuo + l.fonte * 0.9);
  });

  it("nomes longos ENCOLHEM a fonte para caber", () => {
    const { l, ok } = cabe(W, est("Maximiliana"), est("Bartholomeu"));
    expect(l.fonte).toBeLessThan(58);
    expect(ok).toBe(true);
  });

  it("o nome 2 longo também é considerado (ele começa no meio)", () => {
    const curto = ajustarMonograma(W, est("Ana"), est("Bo")).fonte;
    const longo = ajustarMonograma(W, est("Ana"), est("Christopherson")).fonte;
    expect(longo).toBeLessThan(curto);
  });

  it("PROPRIEDADE: para qualquer combinação de nomes (1–20 letras) e larguras de tela, nada estoura", () => {
    for (let n1 = 1; n1 <= 20; n1++) {
      for (let n2 = 1; n2 <= 20; n2++) {
        for (const largura of [200, 252, 300, 360]) {
          const a1 = est("x".repeat(n1));
          const a2 = est("y".repeat(n2));
          const { l, ok } = cabe(largura, a1, a2);
          if (l.fonte > MONOGRAMA.fonteMinima) expect(ok, `${n1}/${n2}/${largura}`).toBe(true);
          expect(l.fonte).toBeLessThanOrEqual(MONOGRAMA.fonteBase);
        }
      }
    }
  });

  it("nome absurdo cai no piso de fonte (a caixa tem overflow escondido como última defesa)", () => {
    expect(ajustarMonograma(W, est("x".repeat(60)), est("y".repeat(60))).fonte).toBe(MONOGRAMA.fonteMinima);
  });

  it("CENTRALIZAÇÃO: a caixa do conjunto tem a largura real dos nomes (não a largura toda)", () => {
    const a1 = est("Bárbara");
    const a2 = est("Rildo");
    const l = ajustarMonograma(300, a1, a2);
    const fimDoConteudo = Math.max(MONOGRAMA.recuo + a1 * l.fonte, l.x2 + a2 * l.fonte);
    // recuo igual dos dois lados → o conjunto, centralizado, fica equilibrado com a barra e a marca
    expect(l.larguraConjunto).toBe(Math.ceil(fimDoConteudo + MONOGRAMA.recuo));
    expect(l.larguraConjunto).toBeLessThan(300); // antes, a caixa de 300px deixava sobra só à direita
  });

  it("PROPRIEDADE: o conjunto contém os dois nomes e nunca passa do espaço disponível", () => {
    for (let n1 = 1; n1 <= 20; n1++) {
      for (let n2 = 1; n2 <= 20; n2++) {
        for (const largura of [200, 252, 300, 360]) {
          const a1 = est("x".repeat(n1));
          const a2 = est("y".repeat(n2));
          const l = ajustarMonograma(largura, a1, a2);
          expect(l.larguraConjunto).toBeLessThanOrEqual(largura);
          if (l.fonte > MONOGRAMA.fonteMinima) {
            expect(l.larguraConjunto + 0.01).toBeGreaterThanOrEqual(MONOGRAMA.recuo + a1 * l.fonte);
            expect(l.larguraConjunto + 0.01).toBeGreaterThanOrEqual(l.x2 + a2 * l.fonte);
          }
        }
      }
    }
  });

  it("altura acompanha a fonte (layout não estoura na vertical)", () => {
    const grande = ajustarMonograma(W, est("Ana"), est("Bo"));
    const pequeno = ajustarMonograma(W, est("Maximiliana"), est("Bartholomeu"));
    expect(pequeno.altura).toBeLessThan(grande.altura);
  });
});
