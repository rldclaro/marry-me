# Etapa 7 — Splash · Implementação

> Spec: `docs/00-spec.md` (§7 e critérios de aceite §11). Visual: `docs/mockups/splash.html`.
> Conceitos: `01-conceitos.md`.

## O que foi feito

1. **Splash** (`src/components/splash/splash.tsx`) no layout raiz, paleta vinho/dourado/creme:
   - **casal cadastrado** → monograma (primeiros nomes, Great Vibes, cascata diagonal) + barra + "preparando o grande dia" + marca MARRY ME (Cormorant) + "do sonho ao altar";
   - **cadastro incompleto** (sem login ou sem casamento) → só a marca + slogan (e a barra).
2. **Barra de progresso real** por marcos (HTML, documento, fontes, hidratação, `load`), com as **alianças** na ponta.
3. **Saída**: mínimo ~1,1 s, sai assim que completa; teto 4 s; trava CSS aos 6 s sem JS; fade-out de 0,5 s; respeita `prefers-reduced-motion`.
4. **Uma vez por sessão** (sessionStorage + script no `<head>` que evita piscar no F5).
5. **Streaming**: `<Suspense>` no layout raiz (a splash pinta antes do resto) + `src/app/(app)/loading.tsx` (esqueleto; os dados chegam depois e fecham a etapa "dados").
6. **Estado no servidor** (`obterEstadoSplash`): sessão → casamento → primeiros nomes. Qualquer falha vira "só a marca" (nunca derruba a página).

## Arquivos

```
src/lib/splash.ts                    estado, pesos do progresso, msAteSair, ajustarMonograma, script "já vista"
src/server/splash-estado.ts          estadoSplashPara(db, sessão) — testável
src/server/splash.ts                 obterEstadoSplash() (cache por requisição, com auth)
src/components/splash/splash.tsx     componente (client)
src/app/layout.tsx                   script no head, <Splash>, <Suspense>, fontes (Cormorant itálico)
src/app/(app)/loading.tsx            esqueleto para o streaming
src/app/globals.css                  cores vinho/dourado/creme, animações, trava de segurança
```

## Decisões

| Decisão | Motivo |
|---|---|
| Splash no layout **raiz** | Precisa aparecer em qualquer porta de entrada (login, primeiro acesso, painel) com o estado certo. |
| Barra também no estado "só a marca" | Ela é o próprio indicador de carregamento; o pedido "só a marca" foi lido como "sem monograma". |
| Uma vez por **sessão** (aba) | Abrir o app = splash; F5 e navegação interna não repetem. |
| Mínimo 1,1 s / teto 4 s / trava CSS 6 s | Spec: ~1–1,5 s ou até carregar; nunca eterno — nem sem JS. |
| `role="status"` + `progressbar` com `aria-valuenow` | Leitores de tela anunciam o carregamento. |
| Layout raiz consulta sessão + casamento | Necessário para os nomes. Pequeno custo por carregamento completo (não por navegação interna). |

## Testes

- **splash.test.ts** (unit): estado (primeiro nome; incompleto → marca); progresso (pesos = 100; só completa com todas; sem `load` não completa; repetição não conta 2×); saída (espera o mínimo; sai na hora se já passou; teto; limites do spec); script tolera ausência de storage; **auto-ajuste** (mantém 58px para nomes curtos; nome 2 no meio do 1; longos encolhem; nome 2 longo também conta; **propriedade: 1.600 combinações nome×nome×largura sem estourar**; piso; altura acompanha).
- **splash-render.test.tsx** (unit, SSR real): HTML do monograma, marca, slogan, barra em 15%, alianças, classe de segurança; estado só-marca sem monograma; **nomes escapados (sem injeção)**; nomes longos já saem do servidor com fonte menor.
- **splash.db.test.ts** (Neon, rollback): sem sessão/sem casamento → marca; com casal → primeiros nomes do **próprio** casamento.

## Ajuste pós-validação (a pedido do casal)

**1. Tempo mínimo maior:** `MINIMO_MS` passou de ~1,1 s para **2,5 s**. Teto (4 s), trava CSS (6 s) e barra real inalterados.

**2. Splash não aparecia no celular — causas e correção:**

- Investigação: o servidor entrega **o mesmo HTML** para celular e desktop (comparado com user-agent de iPhone e de desktop) e a splash não tem nenhuma lógica por aparelho (sem userAgent, largura de tela ou `md:hidden`). Ou seja, não era layout — era comportamento.
- **Causa 1 — "uma vez por aba" (sessionStorage):** no celular a aba fica aberta por dias; reabrir o navegador ou trocar de app não cria aba nova. Depois da 1ª vez, a splash praticamente nunca reaparecia.
  → **Nova regra:** aparece sempre que o app é **aberto** (link, URL, ícone na tela inicial — navegação `navigate`) e **não** repete em F5 (`reload`) nem em voltar/avançar (`back_forward`). Igual em celular e desktop; sem sessionStorage.
- **Causa 2 — tempo contado desde o início da navegação:** se o servidor demorava (ex.: banco do Neon "acordando"), esse tempo era descontado; ao hidratar, a splash podia sumir quase na hora — pior no celular (rede/CPU mais lentas).
  → **Correção:** um marcador (`window.__mmSplashInicio`) gravado logo após o HTML da splash; mínimo e teto contam **a partir de quando ela apareceu**.

Novos testes: regra por tipo de navegação (5 casos), script sem storage/sem detecção de aparelho, tempo contado desde o aparecimento (incluindo marcador ausente/inválido), mínimo = 2,5 s e teto > mínimo.

## Mudança de fluxo: a splash é a transição login → Visão Geral (a pedido do casal)

```
/login (sem splash) ──entrar──► splash com os nomes + barra real ──► Visão Geral
abrir o app já logado ────────► splash com os nomes + barra real ──► Visão Geral
sem casal (primeiro acesso) ──► splash só com a marca ───────────► formulário do casal
```

- **Onde fica:** saiu do layout raiz e foi para o **layout do painel** (`src/app/(app)/layout.tsx`).
  Ela aparece quando o painel **monta**: depois do login (navegação interna) ou ao abrir o app já
  logado. Navegar entre telas do painel não remonta o layout → não repete. F5 e voltar/avançar no
  painel também não. Mesma lógica no celular e no desktop (nada depende do aparelho).
- **Login/cadastro/convite:** sem splash. O estado "só a marca" ficou apenas no **primeiro acesso**.
- **Barra real nas duas situações:** o marco "dados" agora é o `SinalPaginaPronta`, renderizado
  dentro do `<Suspense>` do painel junto com o conteúdo — só monta quando a página (com os dados do
  casamento) chegou. Depois do login, em que o documento já estava carregado, a barra ainda reflete
  o carregamento real da Visão Geral.
- **Tempo:** mínimo 2,5 s contado de quando a splash apareceu (no carregamento completo, pelo
  marcador logo após o HTML dela; após o login, pela montagem). Teto 4 s e trava CSS 6 s mantidos.
- **Montagem inicial × por navegação:** o marcador `__mmSplashInicio` só existe num carregamento
  completo e é consumido na montagem; sem ele, a montagem é "por navegação" e a splash sempre aparece.
- `LimparMarcaSplash` (layout raiz) remove a marca de F5 quando a página não tem splash (ex.: F5 no
  /login), para não esconder a splash que aparece depois do login.
- Removidos: `src/server/splash.ts`, `src/server/splash-estado.ts` e o teste de banco correspondente
  (o layout do painel já tem o casamento e usa a função pura `estadoDoSplash`). O layout raiz deixou
  de consultar o banco.

Testes novos (`splash-fluxo.test.ts`): regra de montagem (6 casos, incl. "após o login sempre
mostra, mesmo que o /login tenha vindo de F5"); splash presente no painel e no primeiro acesso;
**ausente** no layout raiz, login, cadastro e convite; sinal de "dados" dentro do Suspense junto
do conteúdo.

## Correção: aviso do React 19 sobre `<script>` (sem perder o "sem flash")

**Aviso:** "Encountered a script tag while rendering React component…" — vinha do
`<script>{SCRIPT_SPLASH_INICIO}</script>` dentro do layout do painel (e do primeiro acesso). Na navegação
login → painel, o React *cria* esse layout no cliente, e scripts criados assim não rodam (daí o aviso).

**Correção (padrão do guia oficial `preventing-flash-before-hydration` do Next 16):**
- Scripts inline só como **filhos diretos do `<head>` do layout raiz** (`<html suppressHydrationWarning>`):
  o de **aparência** (claro/escuro) e o **anti-flash da splash** (F5/voltar). Eles vêm no HTML
  inicial; o React só os reaproveita na hidratação — nunca os cria no cliente.
- O script que marcava o início da splash foi **eliminado**: o instante em que a splash apareceu,
  num carregamento completo, é a **1ª pintura de conteúdo** (First Contentful Paint), medida pelo
  navegador (`inicioDaSplashNoCarregamento`). Sem a medida, conta desde a hidratação (mais tempo, nunca menos).
- "Carregamento completo × navegação" agora é detectado **por componente**, com `useSyncExternalStore`
  (`useMontadoNaHidratacao`): durante a hidratação o React usa o snapshot do servidor. Não depende da
  ordem em que o React hidrata as partes da página.
- Teste: varre `src/` e falha se aparecer `<script>` fora do `<head>` do layout raiz.
