# Etapa 10 — Convidados: implementação

## Arquivos

| Camada | Arquivo | O que faz |
|---|---|---|
| Banco | `prisma/schema.prisma` | enum `StatusConvidado` + model `Convidado` (`@@index([casamentoId])`, cascata) |
| Banco | `prisma/migrations/20261120090000_convidados/` | migração **aditiva** (gerada com `migrate diff`, aplicada com `migrate deploy`) |
| Lógica pura | `src/lib/convidados/status.ts` | status, rótulos/cores, leitura do status escrito na planilha |
| Lógica pura | `src/lib/convidados/formulario.ts` | validação de um convidado (tela **e** CSV) |
| Lógica pura | `src/lib/convidados/custos.ts` | `resumirConvidados`: pessoas, custo por pessoa/confirmado, custo por grupo |
| Lógica pura | `src/lib/convidados/csv.ts` | leitor de CSV + `interpretarCsvConvidados` |
| Lógica pura | `src/lib/convidados/impressao.ts` | agrupamento da lista para imprimir |
| Dados | `src/server/dados/convidados.ts` | listar/criar/atualizar/remover/importar, **sempre** com `casamentoId` do contexto |
| Dados | `src/server/convidados.ts` | junta convidados + contratos (custo total) e calcula o resumo |
| Tela | `src/app/(app)/convidados/page.tsx` + `actions.ts` | tela e server actions (salvar, excluir, importar CSV) |
| Tela | `src/app/(app)/convidados/imprimir/page.tsx` | página de impressão |
| Tela | `src/components/convidados/*` | ações, KPIs, custo por grupo, lista, formulário, botões de impressão |
| Shell | `src/lib/navegacao.ts`, `abas-mobile.tsx`, `icone.tsx`, `sidebar.tsx` | "Convidados" na sidebar; barra mobile com "Mais" |
| Estilo | `src/app/globals.css` | bloco `@media print` (`.mm-impressao`) |

## Escopo (multi-tenant)

- Leitura: `where: { casamentoId }`.
- Editar e remover: `updateMany`/`deleteMany` com `where: { id, casamentoId }`. Um id de outro casamento resulta em `count = 0`, a função devolve `false` e nada muda.
- Criar e importar: o `casamentoId` é escrito **por último**, a partir do contexto, e sobrescreve qualquer valor que viesse nos dados.
- [escopo.test.ts](../../tests/unit/escopo.test.ts) passou a verificar também o `createMany`: **todas** as linhas precisam ter o `casamentoId` do contexto.

## Importar CSV (server action `importarCsv`)

1. Recebe o arquivo pelo `FormData`, com limite de 512 KB e 2.000 convidados.
2. `interpretarCsvConvidados` separa as linhas que viram convidados das ignoradas (com o número da linha e o motivo).
3. `importarConvidados` grava tudo num único `createMany` e devolve o resumo da tela: importados × ignorados, mais as linhas vazias puladas.

Os importados **se somam** aos que já existem, mas **duplicados não entram**. Duplicado é o mesmo **nome + grupo**, sem diferenciar maiúsculas, acentos e espaços (ver `src/lib/convidados/duplicados.ts`). Ele pode já estar na lista do casamento ou se repetir no próprio arquivo; nesse caso, fica só a 1ª ocorrência. Cada duplicado aparece no resumo com a linha e o motivo. Assim, importar o mesmo arquivo duas vezes não muda nada. A mesma pessoa em **outro grupo** conta como outro convidado.

## Navegação

- **Desktop:** Visão Geral, Contratos, Vencimentos, **Convidados**, Checklist, Categorias, Configurações.
- **Mobile:** Início, Contratos, Vencimentos, **Convidados** e **Mais**, que abre Checklist, Categorias e Configurações.
  - O "Mais" fica destacado quando a tela atual é uma dessas.
  - O menu fecha ao tocar fora, com `Esc` ou ao trocar de tela.
  - Um teste garante que todas as telas da sidebar também são alcançáveis no celular.

## Testes

- `tests/unit/convidados.test.ts`:
  - custo por pessoa: mockup, 0 pessoas, 0 confirmados e centavos;
  - custo por grupo: proporção, soma que fecha com o total e grupos escritos de jeitos diferentes;
  - leitor de CSV: separadores, aspas, quebras de linha, BOM e número da linha;
  - importação: padrões, linhas vazias e inválidas, limites e coluna `casamentoId` ignorada;
  - formulário, status e impressão.
- `tests/unit/escopo.test.ts`: as 5 funções de convidados filtram por `casamentoId`; o `createMany` também é verificado.
- `tests/unit/schema.test.ts`:
  - model e enum de convidados;
  - migrações aditivas;
  - navegação em `navegacao.test.ts`.
- `tests/db/convidados.db.test.ts` (Neon, rollback):
  - CRUD com os padrões do banco;
  - CSV importado no casamento certo;
  - custo usando **só** os contratos do próprio casamento;
  - **isolamento** A × B.
