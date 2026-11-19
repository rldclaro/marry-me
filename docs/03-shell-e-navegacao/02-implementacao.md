# Etapa 3 — Shell + navegação · Implementação

> Spec: `docs/00-spec.md` (seção 8). Visual: `docs/mockups/menu-desktop.html` e `menu-mobile.html`.
> Conceitos: `01-conceitos.md`.

## O que foi feito

1. **Shell** no layout `src/app/(app)/layout.tsx`:
   - **Desktop (≥768px):** sidebar fixa com marca (selo `B&R` + MARRY ME + nome do casal), itens, "Em breve · Necessidades (Fase 2)" e card do casal com contagem regressiva.
   - **Mobile:** barra superior (selo + MARRY ME + atalho para Config) e barra de abas no rodapé.
2. **Rotas** (conteúdo placeholder), todas com usuário logado + casamento exigidos:
   `/` (Visão Geral) · `/contratos` · `/vencimentos` · `/checklist` · `/categorias` · `/configuracoes`.
   Os placeholders já usam dados **escopados** (nº de fornecedores, contratos, parcelas, membros).
3. **`/primeiro-acesso`**: logado sem casamento cai aqui (o onboarding real é a Etapa 6).
4. **Proxy** (`src/proxy.ts`): sem sessão → `/login` (exceto `/login` e `/cadastro`).
5. **Config do NextAuth dividida**: `src/auth.config.ts` (leve, para o proxy) + `src/auth.ts` (completa).
6. **Paleta e fontes do mockup** em `globals.css` (`@theme`) e `layout.tsx` (`next/font`).
7. **Sair** agora fica em Configurações (como no spec).

## Arquivos

```
src/proxy.ts                         redirecionamento otimista p/ /login
src/auth.config.ts                   config NextAuth sem banco (proxy)
src/server/pagina.ts                 exigirContextoDaPagina() (sessão + casamento, com cache)
src/lib/navegacao.ts                 itens desktop/mobile + rotaAtiva()
src/lib/casal.ts                     nomes, iniciais, selo, dias até o casamento (fuso SP)
src/lib/rotas.ts                     rotas públicas
src/components/shell/                sidebar, topo-mobile, abas-mobile, icone, cabecalho
src/app/(app)/layout.tsx             o shell
src/app/(app)/**/page.tsx            6 telas placeholder
src/app/primeiro-acesso/page.tsx     logado sem casamento
```

## Decisões

| Decisão | Motivo |
|---|---|
| Sidebar com **Categorias** e **Necessidades (Em breve)** | Assim está no mockup desktop e no spec §8. "Categorias vive dentro da Visão Geral" vale para o **mobile**. |
| Ordem da sidebar = mockup (Checklist antes de Categorias) | O spec lista em outra ordem; o mockup é a referência visual. |
| `/` é a Visão Geral | É a tela "Início" das abas; evita uma rota extra. |
| `/categorias` como rota própria (desktop) | Item da sidebar precisa de destino. No mobile, o conteúdo de categorias vai entrar na Visão Geral (Etapa 5). |
| Ícone de Config no topo mobile vira link | No mockup ele é só um ícone; virou atalho para `/configuracoes`. |
| Cores como tokens nomeados (`bg-accent`, `text-suave`…) | Evita hex espalhado; na Etapa 8 viram OKLCH + claro/escuro + `--accent` customizável, sem tocar nos componentes. |
| Breakpoint `md` (768px) | Tablet em pé já mostra a sidebar; abaixo disso, abas. |
| Contagem sem data → "defina a data" | O seed não tem data; onboarding (Etapa 6) define. |

## Testes desta etapa

- **navegacao.test.ts**: itens desktop/mobile exatamente como spec+mockup; mobile sem Categorias; Necessidades só "Em breve" e sem rota; **toda rota do menu tem `page.tsx`**; `rotaAtiva` (inclui sub-rotas e "/" exato); **toda página e o layout de `(app)` chamam `exigirContextoDaPagina()`** (teste falha se alguém criar uma página sem o guarda).
- **casal.test.ts**: primeiro nome, iniciais (com acento), selo; dias até o casamento no fuso de SP (inclui o caso 23h30); textos da contagem; data longa sem deslocar fuso.
- **rotas.test.ts**: rotas públicas; o `matcher` do proxy (lido do próprio `proxy.ts`) cobre páginas e ignora `/api/auth`, `_next` e arquivos.
