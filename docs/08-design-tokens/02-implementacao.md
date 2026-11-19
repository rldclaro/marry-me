# Etapa 8 — Design tokens · Implementação

> Spec: `docs/00-spec.md` (§10). Conceitos: `01-conceitos.md`.

## O que foi feito

1. **Tokens semânticos em OKLCH** (`src/lib/tokens.ts`): neutros, **status** (fixo), **accent** (4 presets) e splash — cada um com versão **clara e escura**.
2. **CSS gerado** (`src/app/tokens.css`, via `npm run tokens`): `@theme` do Tailwind 4 (modo claro + Rosé), blocos `[data-tema="…"]` por preset e `@media (prefers-color-scheme: dark)` com neutros, status e accent escuros.
3. **Preset aplicado por atributo** (`data-tema` no painel) em vez de estilo inline — assim responde ao modo escuro.
4. **Contraste do Rosé resolvido**: `accent` (rosé de marca, = mockup) só para preenchimentos; textos usam `accent-texto` (mesmo matiz, mais escuro no claro / mais claro no escuro).
5. **AA em todos os textos**: também escurecidos `suave`, `apagado`, `pago` e `avencer` (eram < 4,5 no mockup); textos da splash com opacidade 75%/80% (antes 55%/60%).
6. **Migração dos componentes** (22 arquivos): `text-accent`/`text-accent-forte` → `text-accent-texto`; `text-white` → `text-sobre-accent`; login/cadastro saíram de `neutral-*`/`red-700` para tokens.
7. `src/lib/cor.ts`: conversão OKLCH → sRGB, contraste WCAG, sobreposição com opacidade (para os testes).

## Tokens

| Grupo | Tokens | Customizável? |
|---|---|---|
| Neutros | fundo, superficie, borda, divisor, hover, chip, texto, texto-2, suave, apagado | não |
| Status | pago, pago-suave, avencer, avencer-suave, vencido, vencido-suave | **nunca** |
| Accent | accent, accent-forte, accent-texto, accent-suave, accent-2, accent-3, sobre-accent | sim (preset) |
| Splash | vinho, dourado, creme | não |

## Decisões

| Decisão | Motivo |
|---|---|
| Modo escuro pela preferência do sistema (sem botão) | Spec pede claro/escuro; um seletor manual pode vir depois sem mudar os tokens. |
| Rosé de marca idêntico ao mockup | Identidade preservada; o ajuste é só no token de **texto**. |
| Accent dos presets: preenchimento igual nos dois modos | Texto branco ≥ 4,7:1 em qualquer modo; no escuro muda o `accent-texto`/`accent-suave`. |
| Azul do hover com intensidade reduzida (C 0,149 → 0,14) | O original ficava fora do gamut sRGB (cada navegador ajustaria diferente). |
| `suave` e `apagado` quase iguais no claro | AA em todos os textos exige ≥ 4,5; a hierarquia visual fica por tamanho/peso. |
| Bolinhas do seletor de tema com as cores do mockup | São amostras (não texto). |
| Cores das categorias (pontinhos) fora dos tokens | Elementos decorativos, não texto; sem significado de status. |

## Testes (`tests/unit/tokens.test.ts`)

- **AA em cada par texto/fundo** (≈ 500): neutros sobre todos os fundos (inclusive os "suaves" de status e de accent), `accent-texto` sobre neutros e accent-suave, `sobre-accent` sobre accent e accent-forte, status sobre neutros e o próprio suave — **2 modos × 4 presets**.
- Pendência da Etapa 6 resolvida (rosé de texto ≥ 4,5 no marfim; rosé de marca < 4,5 → não usado como texto).
- Splash: creme e dourado sobre vinho; textos semitransparentes medidos com a sobreposição real; o componente usa as opacidades testadas.
- Todos os tokens dentro do gamut sRGB; matizes de status (verde/âmbar/vermelho) nos dois modos.
- CSS gerado em dia com o TS; `globals.css` sem cores à mão; modo escuro com todos os tokens; **blocos de preset só mexem em accent** (status fixo).
- **Nenhuma cor fora dos tokens**: varre `src/` e falha se aparecer classe de cor do Tailwind que não seja token (ex.: `text-white`, `red-700`).

## Seletor de Aparência (claro / escuro / sistema)

Em **Configurações → Aparência**: Claro, Escuro ou Sistema (padrão — segue o Windows/celular).

- **Preferência pessoal, por dispositivo**: fica no `localStorage` (`mm-aparencia`), **não** no banco.
  O accent continua sendo do casal (banco, compartilhado); a aparência é de cada um — você e a
  Bárbara podem usar modos diferentes. Um teste garante que não existe campo nem action para isso.
- **Sem piscar**: `SCRIPT_APARENCIA` roda no `<head>` antes da 1ª pintura e marca
  `<html data-modo="claro|escuro">` (Sistema = sem atributo). Valor estranho é ignorado; storage
  bloqueado não quebra a página.
- **Reusa os tokens da Etapa 8**: o CSS gerado tem o escuro em dois caminhos com as MESMAS cores:
  - `:root[data-modo="escuro"]` → escuro forçado;
  - `@media (prefers-color-scheme: dark) { :root:not([data-modo="claro"]) … }` → escuro do sistema,
    a menos que a pessoa tenha forçado o claro.
  Presets (`[data-tema]`) também têm os dois caminhos, com seletor mais específico (vence sem depender da ordem).
- Troca na hora (sem recarregar) e sincroniza entre abas abertas (evento `storage`).

Arquivos: `src/lib/aparencia.ts`, `src/components/casamento/seletor-aparencia.tsx`,
`src/lib/tokens.ts` (geração do CSS), `src/app/layout.tsx` (script no head).
Testes (`aparencia.test.ts`): leitura/gravação, o TEXTO real do script executado com
localStorage/document falsos, matriz escolha × sistema → modo efetivo (6 casos), os dois caminhos
escuros com tokens idênticos, e "não está no banco".
