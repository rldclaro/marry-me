# Etapa 8 — Conceitos

## 1. Token semântico

Um **token** é um nome para uma decisão de design. Em vez de espalhar `#B0576A` pelo código,
usamos nomes que dizem **para que** a cor serve:

| Token | Para quê |
|---|---|
| `accent` | preenchimento na cor do casal (botões, barras, avatar) |
| `accent-texto` | **texto** na cor do casal |
| `sobre-accent` | texto em cima de um botão `accent` |
| `pago` / `avencer` / `vencido` | status — sempre verde / âmbar / vermelho |
| `fundo`, `superficie`, `texto`, `suave`… | neutros |

Trocar o tema, ativar o modo escuro ou corrigir um contraste muda **o valor** do token — nenhum
componente precisa ser alterado.

## 2. Accent × Status

- **Accent** é a identidade do casal: dá para escolher entre Rosé, Azul, Verde e Dourado.
- **Status** comunica significado (pago / a vencer / vencida). Se o casal pudesse mudá-lo, o
  verde do "pago" poderia virar a cor do tema e a informação se perderia. Por isso é **fixo**: o
  CSS dos presets só mexe nos tokens de accent (um teste garante).

## 3. OKLCH

`oklch(L C h)` descreve a cor como o olho percebe: **L** = claridade (0 preto → 1 branco),
**C** = intensidade, **h** = matiz (0–360°). A vantagem: dá para escurecer um rosé mexendo só no
**L**, sem mudar o "jeitão" da cor. Foi assim que nasceu o `accent-texto`: mesmo matiz do Rosé de
marca, um pouco mais escuro.

## 4. Contraste WCAG AA

A legibilidade é medida pela **razão de contraste** entre texto e fundo (de 1 a 21). O nível AA
exige **≥ 4,5:1** para texto normal. Medições desta etapa:

- Rosé de marca (`#B0576A`) sobre o marfim: **4,45** → reprovado como texto. Fica só para preenchimentos.
- `accent-texto` (rosé mais escuro) sobre o marfim: **5,4** ✓.
- Cinza `suave` do mockup (#8B827A): 3,6 → escurecido para passar. O mesmo para `apagado`, o verde do "pago" e o âmbar do "a vencer" usados como texto.

Os testes calculam o contraste de **cada par texto/fundo que aparece no app** (≈ 500 combinações:
2 modos × 4 presets × todos os fundos).

## 5. Modo claro e escuro

O app segue a preferência do sistema (`prefers-color-scheme`). No escuro, os fundos ficam escuros
e os textos claros; o `accent-texto` vira um tom **mais claro** do mesmo matiz (para contrastar com
fundo escuro). `color-scheme: dark` faz o navegador desenhar campos nativos (calendário, rolagem)
também no escuro. A splash usa sua paleta própria (vinho/dourado/creme) nos dois modos.

## 6. CSS gerado

As cores vivem em **um** arquivo TypeScript (`src/lib/tokens.ts`). O comando `npm run tokens`
escreve o CSS (`src/app/tokens.css`). Vantagem: os testes de contraste leem os mesmos números
que o navegador usa — e um teste avisa se alguém editar um sem regenerar o outro.
