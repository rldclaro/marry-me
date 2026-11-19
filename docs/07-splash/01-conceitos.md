# Etapa 7 — Conceitos

## 1. Por que a barra é "real" (e não um timer disfarçado)

Uma barra falsa anda sozinha com o relógio. A nossa só anda quando **algo de fato carregou**.
Cada marco tem um peso:

| Marco | O que significa | Como sabemos | Peso |
|---|---|---|---|
| `html` | o HTML com a splash chegou e foi pintado | se a splash está na tela, já aconteceu | 15 |
| `documento` | o navegador terminou de ler a página | evento `DOMContentLoaded` | 20 |
| `fontes` | as fontes (Great Vibes, Cormorant) carregaram | `document.fonts.ready` | 20 |
| `app` | o JavaScript assumiu a página (hidratação) | o componente montou | 20 |
| `dados` | o documento INTEIRO chegou, com os dados | evento `load` | 25 |

O truque do último marco: a Visão Geral agora é enviada em **streaming** (`loading.tsx`). O navegador
recebe primeiro a splash e o esqueleto, e os dados chegam depois **no mesmo documento**. O evento
`load` só dispara quando esse documento termina — ou seja, quando os dados chegaram.

## 2. Não bloquear, nunca ficar eterna

- Sai quando a barra chega a 100% **e** já passou o tempo mínimo (~2,5 s) — para dar tempo de ver.
- Se algo demorar demais, sai no **teto de 4 s** mesmo assim.
- E se o JavaScript nem carregar? Uma **animação só de CSS** esconde a splash aos 6 s. Sem JS, sem loader eterno.
- Esses tempos contam **a partir de quando a splash apareceu** (um marcador gravado logo depois do
  HTML dela) — e não do início da navegação. Assim, um servidor lento não "rouba" o tempo de exibição.

## 3. Quando aparece

O navegador informa **como** a página foi aberta (*Navigation Timing*):

| Tipo | Exemplo | Splash? |
|---|---|---|
| `navigate` | link, URL digitada, ícone na tela inicial do celular | **sim** |
| `reload` | F5 / puxar para atualizar | não |
| `back_forward` | botão voltar/avançar | não |

Um script minúsculo no `<head>` — que roda **antes** da pintura — lê esse tipo e, em F5/voltar,
marca o `<html>` para o CSS esconder a splash (sem "piscar"). A regra é a mesma no celular e no
desktop. (Antes era "uma vez por aba"; no celular a aba vive dias, então ela quase nunca reaparecia.)

## 4. Auto-ajuste do monograma

Os nomes ficam em cascata: o 1º no alto à esquerda, o 2º começa **no meio** do 1º e desce. Para
caber, as duas linhas precisam respeitar a largura da caixa. Com a largura de cada nome proporcional
à fonte (`a·s`), o maior tamanho que cabe é:

```
s = mín( 58px , (largura − 2·recuo) / máx( a1 , a1/2 + a2 ) )
```

- **No servidor** (antes do JS), `a` é estimado pelo nº de letras — nomes longos já chegam menores.
- **No navegador**, depois que a fonte carrega, medimos o texto de verdade (canvas `measureText`) e
  refinamos — também ao girar o celular/redimensionar.
- Piso de 12px + `overflow: hidden` são a última defesa para nomes absurdos.
