# Etapa 11 — Necessidades e Inclusos: implementação

## Arquivos

| Camada | Arquivo | O que faz |
|---|---|---|
| Banco | `prisma/schema.prisma` | enum `StatusNecessidade`; models `Necessidade` e `ItemIncluso` |
| Banco | `prisma/migrations/20261120150000_necessidades_inclusos/` | migração **aditiva** (só cria tabelas, índices e FKs novas) |
| Lógica pura | `src/lib/necessidades/template.ts` | catálogo padrão (20) |
| Lógica pura | `src/lib/necessidades/progresso.ts` | `statusDerivado`, `prepararNecessidades`, progresso, seções do filtro |
| Lógica pura | `src/lib/necessidades/formulario.ts` | validação de necessidade e de item incluso |
| Dados | `src/server/dados/necessidades.ts` | necessidades + inclusos, escopados; `sincronizarStatusNecessidades` |
| Dados | `src/server/necessidades/semear.ts` | semeadura idempotente + `popularCasamentosSemNecessidades` |
| Script | `prisma/popular-necessidades.ts` | `npm run necessidades:popular` (`-- --seco` só conta) |
| Tela | `src/app/(app)/necessidades/*` | página + actions (salvar/excluir necessidade) |
| Tela | `src/app/(app)/contratos/inclusos-actions.ts` | actions dos inclusos (salvar/excluir) |
| Tela | `src/components/necessidades/*` | progresso, filtros, seções, formulário |
| Tela | `src/components/contratos/inclusos.tsx` | seção "Inclusos" no detalhe do contrato |
| Ajuste | `src/app/(app)/contratos/actions.ts` | excluir contrato + ressincronizar status (mesma transação) |
| Ajuste | `src/server/onboarding.ts` | casamento novo nasce com checklist **e** necessidades |
| Navegação | `src/lib/navegacao.ts`, `sidebar.tsx` | Necessidades na sidebar e no "Mais"; "Em breve" some quando vazio |

## Escopo (multi-tenant)

| Operação | Filtro |
|---|---|
| listar / editar / remover necessidade | `{ id, casamentoId }` |
| listar itens de um contrato | `{ contratoId, contrato: { casamentoId } }` |
| criar item | antes, confere `contrato.findFirst({ id, casamentoId })` |
| editar / remover item | `{ id, contrato: { casamentoId } }` |
| vincular a uma necessidade | antes, confere `necessidade.findFirst({ id, casamentoId })` |
| sincronizar status | `updateMany({ casamentoId, … })`, só o casamento do contexto |

O [escopo.test.ts](../../tests/unit/escopo.test.ts) cobre as 9 funções novas. Para `itemIncluso.create`, ele exige que o contrato tenha sido conferido como do casamento do contexto na mesma operação.

## A tela `/necessidades`

- **Progresso:** "X de Y cobertas", "N em aberto" em âmbar e barra verde.
- **Filtros:** Todas / Em aberto / Cobertas.
- **Em aberto:** "Ainda não contratado" e o link **Contratar**, que leva a `/contratos/novo`.
- **Cobertas:** "Incluso: [Fornecedor]", com link para o contrato e sem repetir o fornecedor.
- **Criar, editar e remover:** "+ Necessidade" e o lápis de cada linha. Ao remover uma necessidade coberta, o app avisa que os itens continuam no contrato.

## Detalhe do contrato → "Inclusos"

- **Item:** "+ Incluso" com descrição, quantidade, categoria (padrão: a do contrato) e "Cobre a necessidade".
- **Seletor de necessidade:** separa "Em aberto" de "Já cobertas"; dá para cobrir a mesma necessidade com mais de um fornecedor.
- **Lista:** cada item vinculado mostra o selo "Cobre: [Necessidade]".

## Testes

- `tests/unit/necessidades.test.ts`:
  - catálogo e status derivado;
  - fornecedores sem repetir e ordenação;
  - progresso do mockup (14/20 = 70%), lista vazia e filtros;
  - formulários e semeadura, inclusive no onboarding.
- `tests/unit/escopo.test.ts`:
  - escopo das funções novas;
  - vínculo com necessidade ou contrato de outro casamento é recusado;
  - toda escrita de item ressincroniza o status.
- `tests/unit/schema.test.ts`: models, enums, FKs (cascata e SET NULL) e migração aditiva.
- `tests/db/necessidades.db.test.ts` (Neon, rollback):
  - catálogo no onboarding;
  - cobrir e descobrir por item, por vínculo e por contrato removido;
  - dois fornecedores na mesma necessidade;
  - necessidade removida mantém o item;
  - **isolamento** A × B, inclusive o vínculo cruzado.
