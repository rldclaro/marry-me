// Renderiza a splash como o servidor faz (SSR) e confere o HTML que chega ao navegador.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Splash } from "@/components/splash/splash";

describe("Splash (HTML do servidor)", () => {
  it("casal cadastrado: monograma com os dois nomes, marca, slogan e barra real em 15% (HTML recebido)", () => {
    const html = renderToStaticMarkup(<Splash estado={{ tipo: "monograma", nome1: "Bárbara", nome2: "Rildo" }} />);
    expect(html).toContain("Bárbara");
    expect(html).toContain("Rildo");
    expect(html).toContain("Marry Me");
    expect(html).toContain("do sonho ao altar");
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="15"');
    expect(html).toContain("width:15%");
    expect(html).toContain("mm-splash"); // classe com a trava de segurança em CSS
    expect(html).toContain("<svg"); // alianças na ponta da barra
  });

  it("monograma: caixa do conjunto com largura própria, dentro de um contêiner que centraliza", () => {
    const html = renderToStaticMarkup(<Splash estado={{ tipo: "monograma", nome1: "Bárbara", nome2: "Rildo" }} />);
    // contêiner (até 300px) centraliza → caixa do conjunto com a largura dos nomes
    expect(html).toMatch(/<div class="[^"]*w-\[min\(300px,82vw\)\][^"]*justify-center[^"]*"><div data-monograma="true" class="relative flex-none" style="width:\d+px;height:[\d.]+px"/);
    const largura = Number(/data-monograma="true" class="[^"]*" style="width:(\d+)px/.exec(html)?.[1]);
    expect(largura).toBeGreaterThan(0);
    expect(largura).toBeLessThan(300); // menor que o contêiner → sobra dividida dos dois lados
  });

  it("cadastro incompleto: só a marca e o slogan, sem monograma", () => {
    const html = renderToStaticMarkup(<Splash estado={{ tipo: "marca" }} />);
    expect(html).toContain("Marry Me");
    expect(html).toContain("do sonho ao altar");
    expect(html).not.toContain('role="img"');
    expect(html).not.toContain("font-script");
  });

  it("nomes são escapados (sem injeção de HTML)", () => {
    const html = renderToStaticMarkup(<Splash estado={{ tipo: "monograma", nome1: "<script>x</script>", nome2: "B" }} />);
    expect(html).not.toContain("<script>x</script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("nomes longos já saem do servidor com a fonte reduzida (sem esperar o JavaScript)", () => {
    const curto = renderToStaticMarkup(<Splash estado={{ tipo: "monograma", nome1: "Ana", nome2: "Bo" }} />);
    const longo = renderToStaticMarkup(<Splash estado={{ tipo: "monograma", nome1: "Maximiliana", nome2: "Bartholomeu" }} />);
    const fonte = (html: string) => Number(/font-size:([\d.]+)px/.exec(html)?.[1]);
    expect(fonte(curto)).toBe(58);
    expect(fonte(longo)).toBeLessThan(58);
  });
});

describe("detecção de hidratação (sem <script>)", () => {
  it("no HTML do servidor a splash se considera 'montada na hidratação' (snapshot do servidor = true)", async () => {
    const { useMontadoNaHidratacao } = await import("@/components/splash/sinais");
    function Sonda() {
      return <span>{String(useMontadoNaHidratacao())}</span>;
    }
    expect(renderToStaticMarkup(<Sonda />)).toBe("<span>true</span>");
  });
});
