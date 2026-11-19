// Splash — lógica pura: estado, progresso real, saída (nunca eterna) e auto-ajuste do monograma.
import { describe, expect, it } from "vitest";
import {
  ETAPAS, MAXIMO_MS, MINIMO_MS, MONOGRAMA, SCRIPT_SPLASH_VISTO, ajustarMonograma, calcularProgresso, estadoDoSplash,
  larguraEstimadaPorPx, msAteSair, type EtapaCarregamento,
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
  it("tudo carregado cedo → espera até o mínimo (~1,1 s)", () => {
    expect(msAteSair(300, 100)).toBe(MINIMO_MS - 300);
  });

  it("tudo carregado depois do mínimo → sai na hora", () => {
    expect(msAteSair(1800, 100)).toBe(0);
  });

  it("ainda carregando → aguarda no máximo até o teto", () => {
    expect(msAteSair(1000, 75)).toBe(MAXIMO_MS - 1000);
    expect(msAteSair(MAXIMO_MS + 500, 15)).toBe(0);
  });

  it("mínimo entre 1 e 1,5 s; teto finito", () => {
    expect(MINIMO_MS).toBeGreaterThanOrEqual(1000);
    expect(MINIMO_MS).toBeLessThanOrEqual(1500);
    expect(MAXIMO_MS).toBeLessThanOrEqual(5000);
  });

  it("script de 'já vista' é mínimo e tolera navegador sem sessionStorage", () => {
    expect(SCRIPT_SPLASH_VISTO).toMatch(/^try\{.*\}catch\(e\)\{\}$/);
    expect(SCRIPT_SPLASH_VISTO).toContain("mm-splash-visto");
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

  it("altura acompanha a fonte (layout não estoura na vertical)", () => {
    const grande = ajustarMonograma(W, est("Ana"), est("Bo"));
    const pequeno = ajustarMonograma(W, est("Maximiliana"), est("Bartholomeu"));
    expect(pequeno.altura).toBeLessThan(grande.altura);
  });
});
