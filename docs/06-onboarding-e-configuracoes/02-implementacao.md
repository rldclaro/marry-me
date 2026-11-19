# Etapa 6 — Primeiro acesso e Configurações · Implementação

> Spec: `docs/00-spec.md` (seções 4, 5, 9). Visual: `docs/mockups/onboarding.html` e `configuracoes.html`.
> Conceitos: `01-conceitos.md`.

## O que foi feito

1. **Primeiro acesso** (`/primeiro-acesso`): "Bem-vindos" (Great Vibes), Passo 1 de 2, nomes/data/orçamento → cria Casamento + OWNER → **Passo 2** (`/primeiro-acesso/convite`): convidar parceiro (opcional) → Visão Geral. Avisa se já existe convite para o e-mail da pessoa.
2. **Convite do parceiro** (spec §4): OWNER informa o e-mail → link `/convite/<token>` válido por 7 dias, para copiar e enviar. Página do convite trata: não logado (criar conta / entrar e voltar), e-mail diferente, já membro, membro de outro casamento, inválido/expirado/usado/cancelado. Aceitar → `Membership(PARCEIRO)` do casamento do convite.
3. **Configurações** (`/configuracoes`, mockup): O casal (→ `/configuracoes/casal` para editar nomes/data/orçamento), Acesso compartilhado (membros com "você", owner/ativo, convite pendente com Cancelar, gerar/novo link), Tema do casal (Rosé/Azul/Verde/Dourado), Sair.
4. **Tema aplicado** em todo o app logado (variáveis CSS no layout).
5. **Links** "defina a data" / "defina seu orçamento" da Visão Geral → `/configuracoes/casal`.
6. **Login/cadastro** voltam para `?de=` (validado contra open redirect); `/convite` é rota pública no proxy.

## Mudanças no banco (migração `20261119120000_convites_e_tema`, só aditiva)

- `enum Tema { ROSE AZUL VERDE DOURADO }` + `Casamento.tema` (padrão `ROSE`).
- `model Convite { casamentoId, email, tokenHash @unique, criadoPorId, expiraEm, aceitoEm?, aceitoPorId?, canceladoEm? }`.
- Gerada por `prisma migrate diff` (banco → schema), revisada (sem DROP/DELETE) e aplicada com `migrate deploy`.

## Arquivos principais

```
prisma/schema.prisma, prisma/migrations/20261119120000_convites_e_tema/
src/lib/casamento-form.ts               validação nomes/data/orçamento
src/lib/temas.ts                         paletas, variáveis CSS, contraste
src/lib/redirecionamento.ts              destinoSeguro (anti open-redirect)
src/server/onboarding.ts                 criarCasamentoInicial
src/server/convites/token.ts             gerar/hash token, máscara de e-mail
src/server/convites/aceite.ts            lerConvite, aceitarConvite, convitesPendentesPara
src/server/dados/convites.ts             obterConvitePendente, criarConvite, cancelarConvite (escopados)
src/server/dados/casamento.ts            + atualizarCasamento, definirTema (escopados)
src/app/primeiro-acesso/**               passos 1 e 2
src/app/convite/[token]/**               página + aceitar
src/app/(app)/configuracoes/**           configurações + editar casal + actions
src/components/casamento/*               form do casal, convidar parceiro, seletor de tema
```

## Decisões (algumas precisam do seu OK)

| Decisão | Motivo |
|---|---|
| **Convite por link** (copiar e enviar), não e-mail automático | Enviar e-mail exige provedor (ex.: Resend) = dependência nova + segredo → precisa da sua autorização. O convite é **para um e-mail** e só esse e-mail aceita. |
| Token só como hash; link exibido uma vez | Segurança (banco vazado não gera links). "Novo link" invalida o anterior. |
| Um convite pendente por vez; máx. 2 membros | Spec: o casal = 2 usuários. |
| Só o OWNER convida/cancela; ambos editam casal e tema | Spec §4 (OWNER convida); dados do casal são compartilhados. |
| Data e orçamento opcionais no onboarding | "Ainda não sabemos" é comum; a Visão Geral já lida com nulos. |
| Tema com 4 presets | Pedido explícito nesta etapa (o spec §13 listava "accent customizável" como fora de escopo). |
| Accent de Azul/Verde/Dourado mais escuro que a bolinha | Contraste AA com texto branco. A bolinha mantém a cor do mockup. |
| Rosé mantém a cor do mockup | Como texto sobre o marfim dá 4,45:1 (AA exige 4,5) — **pendência para a Etapa 8**, registrada em teste. |
| Remover parceiro / transferir OWNER | Não pedido; fica para depois. |

## Testes

- **etapa6.test.ts** (unit): formulário do casal (normalização, opcionais, 6 erros, ida-e-volta); temas (presets, fallback, **contraste AA** medido); `destinoSeguro` (10 casos de open redirect); token (aleatório, hash, plausibilidade, máscara); regras de convite (só OWNER, já membro, casal completo, cancela anteriores do mesmo casamento, grava só hash, validade 7 dias).
- **escopo.test.ts**: agora cobre `atualizarCasamento`, `definirTema`, `obterConvitePendente`, `criarConvite`, `cancelarConvite`.
- **schema.test.ts**: Convite (hash único, sem coluna de token), Tema, **nenhuma migração com DROP/TRUNCATE/DELETE**.
- **convites.db.test.ts** (Neon, rollback): onboarding (cria OWNER; não cria segundo); fluxo feliz (parceiro vira PARCEIRO do mesmo casamento e vê os contratos dele; uso único; casal completo); **convite NUNCA leva a outro casamento** (dono de B com o e-mail convidado é recusado e continua só em B; parceiro de A nunca ganha acesso a B); e-mail diferente; token inexistente/adulterado/expirado/cancelado/substituído; B não vê nem cancela convite de A; PARCEIRO não convida; só hash no banco; edição de casal/tema escopada.
