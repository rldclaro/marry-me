# CLAUDE.md — Marry Me

Governança para o Claude Code neste repositório. **Leia antes de qualquer alteração.**

## O projeto
App do casal (Bárbara & Rildo) para centralizar pagamentos e planejamento do casamento.
Spec completo em `docs/00-spec.md`. Construção em **etapas pequenas e testadas** (ver seção 12 do spec).

## Stack
Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS 4 (CSS-first) · Prisma 6 + PostgreSQL (Neon) · NextAuth v5 · React Hook Form + Zod · decimal.js · Vitest.

## Regras invioláveis
1. **Nunca** editar, ler para expor, ou commitar o `.env` / segredos.
2. **Nunca** dar `git push` sem eu autorizar.
3. **Nunca** adicionar dependência nova sem me autorizar antes (explique o porquê).
4. **Nada destrutivo no banco** (drop, truncate, reset, delete em massa, migrações que apagam dados) sem autorização escrita minha.
5. Antes de reportar qualquer etapa concluída, rode `npm test` e `npm run build` e só reporte se ambos estiverem **verdes**.
6. Altere **apenas** o que a etapa pede. Mudança de abordagem relevante → me proponha antes.

## Padrões técnicos
- **Dinheiro:** sempre `Decimal` (Prisma.Decimal / decimal.js). Nunca `Float`.
- **Multi-tenant:** todo dado pertence a um `Casamento`. Toda query é escopada por `casamentoId` via o helper `getCasamentoAtual(session)`. Nenhuma consulta a dados do casamento sem esse filtro.
- **Banco (Neon):** usar a connection string **pooled** (PgBouncer) no Prisma em runtime serverless — nunca a direta.
- **Fuso:** vencimentos em `America/Sao_Paulo`.
- **Testes:** cobrir isolamento por `casamentoId`, geração de parcelas e cálculos da Visão Geral.

## Fluxo de trabalho
- Specs ficam em `docs/`. Cada feature pode ter: `00-spec.md`, `01-conceitos.md`, `02-implementacao.md`, `03-testes.md`.
- Ao concluir uma etapa, reporte um **bloco de validação**: o que foi feito, resultado do `npm test` e do `npm run build`, e o que ficou pendente.

## Escopo
- Fase 1 = fundação (dados, auth, shell, contratos/parcelas, Visão Geral, onboarding, splash, tokens).
- Fase 2 = Checklist (`Tarefa`) e Necessidades/Inclusos. **Não** implementar na Fase 1.
- Fase 3 (público/billing) está fora deste repositório por ora.
