# Etapa 9 — Checklist: implementação

## Arquivos

| Camada | Arquivo | O que faz |
|---|---|---|
| Banco | `prisma/schema.prisma` | enum `FaseChecklist` + model `Tarefa` (com `@@index([casamentoId])`) |
| Banco | `prisma/migrations/20261119180000_checklist/` | migração **aditiva** (gerada com `prisma migrate diff`, aplicada com `migrate deploy`) |
| Lógica pura | `src/lib/checklist/fases.ts` | lista das fases, rótulos, início de cada fase, `faseAtual` |
| Lógica pura | `src/lib/checklist/template.ts` | as 33 tarefas padrão + `tarefasDoTemplate()` |
| Lógica pura | `src/lib/checklist/progresso.ts` | `calcularProgresso`, `agruparPorFase`, `aplicarFiltro` |
| Lógica pura | `src/lib/checklist/formulario.ts` | validação do formulário (título 1–120 caracteres, fase válida) |
| Dados | `src/server/dados/tarefas.ts` | listar/criar/atualizar/marcar/remover, **sempre** com `casamentoId` do `CasamentoAtual` |
| Dados | `src/server/checklist/semear.ts` | `semearChecklist` (idempotente) e `popularCasamentosSemChecklist` |
| Dados | `src/server/onboarding.ts` | passa a semear o checklist na criação do casamento |
| Script | `prisma/popular-checklist.ts` | `npm run checklist:popular` (e `-- --seco` para só contar) |
| Tela | `src/app/(app)/checklist/page.tsx` | carrega as tarefas e a data do casamento |
| Tela | `src/app/(app)/checklist/actions.ts` | server actions: `salvarTarefa`, `alternarTarefa`, `excluirTarefa` |
| Tela | `src/components/checklist/*` | card de progresso, lista com filtros, formulário de tarefa |

## Regras de escopo (multi-tenant)

- Leitura: `findMany({ where: { casamentoId } })`.
- Escrita por id: sempre `where: { id, casamentoId }` com `updateMany`/`deleteMany`. Um id de **outro** casamento não casa com nada: retorna `count = 0`, a função devolve `false` e nada muda.
- Criação: `data.casamentoId` vem do contexto, nunca do formulário.
- O teste [escopo.test.ts](../../tests/unit/escopo.test.ts) exige que **toda** função exportada de `src/server/dados/*` esteja coberta, e as de tarefas entraram na lista.

## A tela

- **Card de progresso**: `X / Y`, percentual e "faltam N". O texto usa `sobre-accent` sem transparência, que é o par com contraste AA testado na Etapa 8.
- **Chips de fase**: "Todas" + as 8 fases. Clicar de novo na fase ativa volta para "Todas". No celular, a fileira rola na horizontal; no desktop, quebra linha.
- **Esconder concluídas**: some com as linhas feitas. Uma fase toda concluída mostra só o cabeçalho, com "Todas as tarefas desta fase foram concluídas".
- **+ Tarefa**: abre o formulário (título + fase). A fase sugerida é a do filtro ativo, senão a fase "agora", senão 12 meses.
- **Editar**: o lápis de cada linha abre o formulário no lugar da linha, com Salvar, Cancelar e **Remover** (com confirmação). `Esc` fecha.
- **Acessibilidade**: cada linha é um `button role="checkbox"` com `aria-checked`; os chips usam `aria-pressed`; a barra usa `role="progressbar"`.

## Popular casamentos existentes

```powershell
npm run checklist:popular -- --seco   # só mostra quantos seriam populados (não grava)
npm run checklist:popular             # grava o template nos casamentos SEM nenhuma tarefa
```

Só cria tarefas e não apaga nem altera nada. Cada casamento é populado na sua própria transação.

## Testes

- `tests/unit/checklist.test.ts`:
  - template: 33 tarefas, as 8 fases, títulos do mockup, ordem e títulos válidos;
  - progresso: 9/33 = 27%, lista vazia e arredondamento para baixo;
  - agrupamento e filtros;
  - fase atual, inclusive em fim de mês;
  - formulário;
  - semeadura: `casamentoId` em todas as linhas, idempotência, `--seco` e onboarding.
- `tests/unit/escopo.test.ts`: as 5 funções de tarefas filtram por `casamentoId`, e as escritas por id usam `{ id, casamentoId }`.
- `tests/unit/schema.test.ts`:
  - model `Tarefa`;
  - enum igual a `FASES`;
  - migração aditiva.
- `tests/db/checklist.db.test.ts` (Neon, rollback):
  - onboarding cria as 33 tarefas;
  - a semeadura é idempotente;
  - o CRUD funciona;
  - **isolamento**: A não lê, não marca, não edita e não remove tarefas do B.
