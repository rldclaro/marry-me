// Matemática de cor: OKLCH → sRGB e contraste WCAG. Usada pelos testes de acessibilidade dos tokens.
// Referências: Björn Ottosson (OKLab) e WCAG 2.x (luminância relativa).

/** [L 0–1, C, h em graus] */
export type Oklch = readonly [number, number, number];

/** OKLCH → sRGB LINEAR (0–1; fora do intervalo = fora do gamut sRGB). */
export function oklchParaLinear([L, C, h]: Oklch): [number, number, number] {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const gama = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const limitar = (c: number) => Math.min(1, Math.max(0, c));

/** Está dentro do gamut sRGB (todo monitor comum mostra igual, sem o navegador "ajustar")? */
export function dentroDoSrgb(cor: Oklch, tolerancia = 0.001): boolean {
  return oklchParaLinear(cor).every((c) => c >= -tolerancia && c <= 1 + tolerancia);
}

/** OKLCH → sRGB com gama (0–1 por canal). */
export function oklchParaSrgb(cor: Oklch): [number, number, number] {
  const [r, g, b] = oklchParaLinear(cor).map((c) => gama(limitar(c)));
  return [r, g, b];
}

/** Luminância relativa WCAG de uma cor sRGB (com gama). */
export function luminancia([r, g, b]: readonly [number, number, number]): number {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** Razão de contraste WCAG (1–21) entre duas cores sRGB. */
export function contrasteSrgb(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export function contraste(a: Oklch, b: Oklch): number {
  return contrasteSrgb(oklchParaSrgb(a), oklchParaSrgb(b));
}

/** Cor `frente` com opacidade `alfa` sobre `fundo` (como o navegador compõe, em sRGB). */
export function sobrepor(frente: Oklch, alfa: number, fundo: Oklch): [number, number, number] {
  const f = oklchParaSrgb(frente);
  const b = oklchParaSrgb(fundo);
  return [0, 1, 2].map((i) => f[i] * alfa + b[i] * (1 - alfa)) as [number, number, number];
}

/** "#RRGGBB" → sRGB 0–1. */
export function hexParaSrgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
}
