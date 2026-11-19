# Etapa 1 — Fundação de dados · Implementação

> Spec: `docs/00-spec.md` (seções 3 e 12). Conceitos: `01-conceitos.md`.

## O que foi feito

1. **Projeto base montado à mão** (sem `create-next-app`, que recusa pasta não vazia e instalaria ESLint não autorizado).
2. **Schema Prisma da Fase 1**: `User`, `Casamento`, `Membership`, `Contrato`, `Parcela` + enums `Papel` e `Categoria`. Nada da Fase 2.
3. **Migração inicial** `20261119000000_init` aplicada no Neon (banco estava vazio — conferido antes).
4. **Seed idempotente**: 1 Casamento (Bárbara & Rildo), 2 Users, 2 Memberships.
5. **Testes**: 30 unitários (`npm test`) + 5 de integração somente leitura (`npm run test:db`).

## Estrutura criada

```
package.json            scripts + dependências com versão exata
tsconfig.json           TS estrito, alias @/* → src/*
next.config.ts          config do Next (vazia por ora)
postcss.config.mjs      plugin do Tailwind 4
vitest.config.ts        2 projetos de teste: unit e db
.gitignore              ignora .env, node_modules, .next
prisma/
  schema.prisma         modelo de dados (Fase 1)
  migrations/           SQL versionado da migração inicial
  seed-dados.ts         dados + lógica do seed (testável)
  seed.ts               ponto de entrada do seed
src/
  app/                  layout, página placeholder, globals.css (Tailwind)
  lib/senha.ts          hashSenha / verificarSenha (scrypt nativo)
tests/
  unit/                 schema, senha, seed (sem banco)
  db/                   leitura do Neon (seed aplicado)
```

## Decisões de implementação

| Decisão | Motivo |
|---|---|
| `url = DATABASE_URL` (pooled) + `directUrl = DIRECT_URL` | App usa pooled; Migrate usa direta (aprovado). |
| `vencimento` e `dataCasamento` como `@db.Date` (sem hora) | São datas civis. Evita o bug clássico de "venceu um dia antes" por fuso. A interpretação em `America/Sao_Paulo` fica no service da Etapa 4. |
| `onDelete: Cascade` nas relações | Ao excluir um contrato, suas parcelas vão junto (sem órfãos). Só acontece em exclusão explícita. |
| `@@index([casamentoId])` também em `Membership` | Não estava no spec; é só um índice (sem efeito em dados) para acelerar "membros do casamento X". |
| IDs `cuid()`; casamento do seed com ID fixo `seed-casamento-barbara-rildo` | O ID fixo permite o upsert idempotente. |
| Seed: Rildo = `OWNER`, Bárbara = `PARCEIRO` | Suposição — é só trocar em `prisma/seed-dados.ts` se preferir o contrário. |
| E-mails do seed: `rildo@marryme.local`, `barbara@marryme.local` | Placeholders (não usei e-mails reais). Trocamos na Etapa 2. |
| Senha do seed | Se `SEED_SENHA` estiver no ambiente, vira o hash dela. Sem ela, a conta é criada com senha aleatória **descartada** (ninguém loga até a Etapa 2). Seed nunca imprime senha. |
| Migração gerada com `migrate diff` + aplicada com `migrate deploy` | `migrate dev` exige terminal interativo e pode propor reset; `deploy` só aplica, nunca reseta. |
| Seed roda com `node prisma/seed.ts` | Type stripping nativo do Node 26 funcionou → **tsx não foi adicionado**. |

## Comandos

```bash
npm test                    # testes unitários (sem banco)
npm run test:db             # integração, somente leitura (precisa do .env)
npm run build               # build de produção
npm run db:migrate:status   # estado das migrações (só lê)
npm run db:migrate:deploy   # aplica migrações pendentes (via DIRECT_URL)
npm run db:seed             # seed idempotente
```

> Para criar **novas** migrações nas próximas etapas: `npx prisma migrate dev --name <nome>` no **seu** terminal (é interativo). Ele usa um *shadow database* temporário no Neon.

## O que os testes cobrem

- **schema.test.ts**: só models da Fase 1; nenhuma entidade da Fase 2 (nem no SQL); enums exatos; todo campo monetário `Decimal(12,2)`; nenhum `Float`; `entrada` default 0; relações tenant-aware; `User` só se liga a `Membership`; `@@unique([userId, casamentoId])`; índices por `casamentoId`/`contratoId`; defaults de `Parcela`.
- **senha.test.ts**: formato do hash, salt aleatório, verificação certa/errada, hash malformado, senha vazia.
- **seed.test.ts**: dados do seed; cria 1+2+2; idempotente; não sobrescreve edição; política de senha.
- **seed.db.test.ts** (Neon): URL é pooled; casamento existe; 2 users com hash scrypt; exatamente 1 OWNER e 1 PARCEIRO; `numeric` volta como `Prisma.Decimal`.

## Pendências / observações

- `npm audit`: 3 alertas *high* em `deepmerge-ts` dentro da **CLI** do Prisma 6 (ferramenta de dev, não vai para o app). Correção só no Prisma 7 (fora da stack do spec). Mantido.
- Aviso do Prisma: `package.json#prisma` (config do seed) será removido no Prisma 7. Mantido de propósito: migrar para `prisma.config.ts` faz o Prisma 6 parar de carregar o `.env` sozinho, o que exigiria mexer na forma de carregar segredos.
- npm 11 bloqueia scripts de instalação por padrão; aprovei os de `prisma`, `@prisma/client` e `@prisma/engines` (necessários para baixar o engine).
- Telemetria anônima do Next está ligada (padrão). Desligar: `npx next telemetry disable`.
