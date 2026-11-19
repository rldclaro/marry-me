# Marry Me — Spec do Produto · 00-spec

> App do casal (Bárbara & Rildo) para centralizar **pagamentos e planejamento** do casamento.
> Princípio: **construir para um casal, modelar para muitos** (tenant-aware desde o dia 1, sem over-engineering de SaaS).
> Execução via Claude Code, em etapas pequenas e testadas.

---

## 1. Visão geral

- **Fase 1 (Fundação):** app privado e funcional — casal compartilhando o painel, contratos/parcelas, orçamento, Visão Geral, splash e navegação.
- **Fase 2 (Planejamento):** módulo Checklist (tarefas por fase) e Necessidades (o que está incluso / o que falta contratar).
- **Fase 3 (Público):** signup, multi-tenancy ativo, LGPD, billing. Fora deste spec.

---

## 2. Stack (mesma do Sabor&Lucro)

Next.js 16 (App Router, Turbopack) + TypeScript · Tailwind CSS 4 (CSS-first) + Radix UI · Prisma 6 + PostgreSQL (Neon, São Paulo) · NextAuth v5 (JWT) · React Hook Form + Zod · decimal.js (espelhando Prisma.Decimal) · Vitest.

**Hospedagem:** Vercel (deploy via `git push`). **Banco:** Neon — usar a connection string **pooled** (PgBouncer) no Prisma, nunca a direta (serverless estoura conexões).

**Governança (CLAUDE.md):** não tocar `.env`; não `git push`; não adicionar dependência sem autorização; nada destrutivo no banco sem autorização escrita; sempre `npm test` + `npm run build` verdes antes de reportar.

---

## 3. Modelo de dados (tenant-aware)

> `Casamento` é o tenant (dono de tudo). Dados nunca ligados direto ao User. Todo valor monetário é `Decimal`.

```
User           { id, nome, email @unique, senhaHash, createdAt }
Casamento      { id, nomeNoivo1, nomeNoivo2, dataCasamento?, orcamentoPlanejado? Decimal(12,2), createdAt }
Membership     { id, userId, casamentoId, papel: OWNER|PARCEIRO, @@unique([userId, casamentoId]) }
Contrato       { id, casamentoId, fornecedor, categoria, valorTotal Decimal(12,2), entrada Decimal(12,2)=0, diaVencimento?, createdAt, @@index([casamentoId]) }
Parcela        { id, contratoId, numero, valor Decimal(12,2), vencimento, pago=false, dataPagamento?, @@index([contratoId]) }

enum Papel     { OWNER PARCEIRO }
enum Categoria { ESPACO ALIMENTACAO DECORACAO FOTOGRAFIA CERIMONIAL VESTUARIO MUSICA ALIANCAS CONVITES CELEBRANTE OUTROS }
```

**Fase 2 (não implementar agora):**
```
Tarefa         { id, casamentoId, fase: FaseChecklist, titulo, concluida=false, ordem }
Necessidade    { id, casamentoId, nome, categoria, status: ABERTO|COBERTO }
ItemIncluso    { id, contratoId, descricao, categoria, quantidade?, necessidadeId? }
```

**Decisões:** entrada é campo do Contrato (não é parcela); `entrada + soma(parcelas) = valorTotal` (validar no service). Parcelas são geradas pelos termos do contrato, num service testado. Fuso dos vencimentos: `America/Sao_Paulo`.

---

## 4. Acesso compartilhado

- 2 Users, ambos membros do mesmo `Casamento` via `Membership`.
- Fluxo: OWNER cria o Casamento → convida o parceiro por e-mail → parceiro cria conta/loga e aceita → vira `PARCEIRO`.
- **Isolamento (inviolável):** toda query a dados do casamento é escopada por `casamentoId`, via helper único `getCasamentoAtual(session)`. RLS no Postgres por `casamentoId` = defesa em profundidade (opcional na Fase 1, obrigatório antes do público).

---

## 5. Primeiro acesso (onboarding)

Ao criar o Casamento, antes do painel, um passo curto define: **nomes dos noivos**, **data do casamento** e **orçamento planejado** (a meta). É esse passo que ativa o splash personalizado.
Tudo editável depois em **Configurações**.

---

## 6. Orçamento planejado vs. custo real

Dois números distintos:
- **Orçamento planejado** (`Casamento.orcamentoPlanejado`) = a meta.
- **Custo real** = soma de `valorTotal` dos contratos.

A Visão Geral mostra o KPI **"Orçamento vs Real"**: planejado, comprometido e a diferença, com **alerta visual quando estourar** a meta.

---

## 7. Splash "Marry Me"

- **Dois estados:** cadastro incompleto → só a marca *Marry Me*; casal cadastrado → monograma com os nomes.
- **Monograma:** nomes (primeiro nome de cada noivo, de `Casamento`) em cascata diagonal, caligrafia (Great Vibes); noivo 1 em cima à esquerda, noivo 2 descendo do meio.
- **Auto-ajuste de fonte (obrigatório):** o tamanho encolhe para caber — nomes longos não estouram o layout.
- **Barra de progresso real** (reflete o carregamento) com ícone de alianças; marca *Marry Me* em serifada (Cormorant Garamond) + slogan.
- **Não bloqueia:** ~1–1,5s ou até os dados carregarem, então transiciona. Nunca loader eterno.
- Paleta do splash: vinho `#3B1D2B`, dourado `#D9B38C`, creme `#F6EBE3`.

---

## 8. Navegação (shell)

- **Desktop:** sidebar — marca + itens (Visão Geral, Contratos, Vencimentos, Categorias, Checklist, Configurações) + card do casal no rodapé.
- **Mobile:** barra de abas no rodapé — Início, Contratos, Vencimentos, **Checklist**, Config (Categorias vive dentro da Visão Geral).

---

## 9. Telas (Fase 1)

- **Visão Geral:** KPIs derivados (custo total, pago, falta, próximo vencimento) + Orçamento vs Real + barra de progresso + próximos vencimentos + gastos por categoria. Página read-only sobre os dados.
- **Contratos:** lista de fornecedores (categoria, valor, barra pago/falta, próxima parcela) + criar contrato (gera parcelas).
- **Vencimentos:** calendário de parcelas por mês; marcar como pago.
- **Configurações:** o casal + data, acesso compartilhado (membros), tema (accent), sair.

---

## 10. Design tokens (cores)

CSS variables (Tailwind 4 `@theme`, OKLCH), separando:
- **Customizável:** `--accent` (cor de marca do casal). Fase 1: 1 tema sólido; presets depois.
- **Fixo pelo sistema (status):** `--status-pago` (verde), `--status-avencer` (âmbar), `--status-vencido` (vermelho) — nunca customizáveis (significado + acessibilidade WCAG, claro e escuro).

---

## 11. Critérios de aceite

- DADO QUE o casal está cadastrado, QUANDO o app abre, ENTÃO o splash exibe o monograma com o nome de cada noivo.
- DADO QUE o cadastro não foi concluído, QUANDO o app abre, ENTÃO o splash exibe apenas a marca *Marry Me*.
- DADO QUE os nomes são longos, QUANDO o monograma renderiza, ENTÃO a fonte encolhe e nada estoura.
- DADO QUE sou membro de um Casamento, QUANDO consulto qualquer tela, ENTÃO vejo apenas dados do MEU casamento.
- DADO QUE existem parcelas pagas e pendentes, QUANDO abro a Visão Geral, ENTÃO total, pago, falta e próximo vencimento estão corretos.
- DADO QUE cadastro um contrato com N parcelas, QUANDO salvo, ENTÃO N parcelas são geradas e `entrada + soma(parcelas) = valorTotal`.
- DADO QUE defini um orçamento planejado, QUANDO o custo real ultrapassa a meta, ENTÃO a Visão Geral mostra alerta de estouro.

---

## 12. Plano de execução (etapas pequenas)

> Cada etapa termina com `npm test` + `npm run build` verdes. Padrão de docs por etapa: 00-spec, 01-conceitos, 02-implementacao, 03-testes.

**Fase 1**
- **Etapa 1 — Fundação de dados:** projeto base, schema Prisma (seção 3, sem Fase 2), migração, seed (1 Casamento + 2 Users + Memberships). Testes.
- **Etapa 2 — Auth + isolamento:** NextAuth, cadastro/login, `getCasamentoAtual`, escopo por `casamentoId`. Testes de isolamento.
- **Etapa 3 — Shell + navegação:** sidebar (desktop) e abas (mobile), rotas.
- **Etapa 4 — Contratos + Parcelas:** CRUD + service de geração de parcelas + validação. Testes do service.
- **Etapa 5 — Visão Geral:** KPIs derivados + Orçamento vs Real. Testes dos cálculos.
- **Etapa 6 — Onboarding + Configurações:** primeiro acesso (nomes, data, orçamento) + tela de config.
- **Etapa 7 — Splash:** dois estados + monograma com auto-ajuste + barra real + transição.
- **Etapa 8 — Design tokens:** accent + status, claro/escuro.

**Fase 2 (depois)**
- **Etapa 9 — Checklist:** entidade `Tarefa` + template padrão por fase (12m → semana) + tela.
- **Etapa 10 — Necessidades/Inclusos:** `Necessidade` + `ItemIncluso`, cobertura e lacunas.

---

## 13. Fora de escopo (por ora)

Signup público, billing/planos, presets de tema e accent customizável, convidados/RSVP, multi-idioma, domínio próprio, RLS obrigatório.
