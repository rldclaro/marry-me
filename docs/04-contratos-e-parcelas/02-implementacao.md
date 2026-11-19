# Etapa 4 — Contratos + Parcelas · Implementação

> Spec: `docs/00-spec.md` (seções 3, 9, 11). Visual: `docs/mockups/contratos.html` e `vencimentos.html`.
> Conceitos: `01-conceitos.md`.

## O que foi feito

1. **Service de parcelas** (`src/lib/contratos/parcelas.ts`): validação dos termos, geração em centavos com soma exata, datas mensais com ajuste de fim de mês, reconstrução dos termos de um contrato salvo.
2. **CRUD de Contrato** escopado por `casamentoId` (`src/server/dados/contratos-escrita.ts`): criar (com parcelas, atômico), editar (regera parcelas se os termos mudarem e não houver pagamento), remover (parcelas em cascata).
3. **Marcar parcela como paga / não paga** com `dataPagamento` (agora / `null`).
4. **Telas** (seguindo os mockups):
   - `/contratos` — cartões com ponto de categoria, valor, barra pago/falta, "Pago R$ X" e "Próx: R$ Y · data"; botão "+" (mobile) / "+ Novo contrato" (desktop).
   - `/contratos/novo` e `/contratos/[id]/editar` — formulário com **prévia ao vivo** das parcelas.
   - `/contratos/[id]` — KPIs (total, já pago, falta), barra, lista de parcelas com Pagar/Desfazer, Editar, Excluir (com confirmação).
   - `/vencimentos` — parcelas agrupadas por mês: chip de data, selo de prazo (âmbar até 3 dias, vermelho se vencida), ✓ + valor riscado quando paga; resumo "N parcelas em 30 dias · R$ X" e alerta de vencidas.
5. **Ajuste extra:** `devIndicators: false` no `next.config.ts` (o indicador cobria a aba "Início").

## Arquivos principais

```
src/lib/dinheiro.ts                          parse pt-BR → Decimal; formatarBRL
src/lib/datas.ts                             datas civis, hoje em SP, meses, formatos
src/lib/contratos/categorias.ts              categorias (rótulo + cor)
src/lib/contratos/parcelas.ts                SERVICE: validarTermos, gerarParcelas, somaConfere…
src/lib/contratos/resumo.ts                  pago/falta/%/próxima; status e prazo da parcela
src/lib/contratos/formulario.ts              texto do form → dados do domínio (+ erros por campo)
src/server/dados/contratos.ts                leituras escopadas (+ com parcelas, + vencimentos)
src/server/dados/contratos-escrita.ts        criar, atualizar, remover, marcarParcela
src/app/(app)/contratos/actions.ts           server actions
src/app/(app)/contratos/**                   lista, novo, detalhe, editar
src/app/(app)/vencimentos/page.tsx           vencimentos por mês
src/components/contratos/*                   cartão, linha de parcela, form, botões, barra
```

## Decisões

| Decisão | Motivo |
|---|---|
| Centavos extras nas **primeiras** parcelas | Diferença máx. de R$ 0,01; prática comum. Trocar para "na última" é 1 linha. |
| `entrada` conta como **já paga** | É quitada na assinatura. Afeta "Pago" e a barra. A Visão Geral (Etapa 5) deve seguir a mesma convenção — confirme se concorda. |
| `numeroParcelas = 0` só quando a entrada quita tudo | Evita contrato "pendurado" sem parcelas. |
| Parcela 1 no 1º vencimento; demais no `diaVencimento` (padrão = dia do 1º) | Permite "1ª dia 25, depois todo dia 10". |
| Sem coluna nova no banco | Nº de parcelas e 1º vencimento são deduzidos das próprias parcelas → **nenhuma migração** nesta etapa. |
| Editar termos com parcela paga = bloqueado | Nunca perder registro de pagamento. Campos ficam somente-leitura e o servidor recusa. |
| Excluir contrato apaga as parcelas (cascata) | Pedido do CRUD; confirmação explícita na tela. É ação do usuário no app, não operação manual no banco. |
| Marcar pago grava **data/hora atual** | Simples. O service já aceita outra data (`quando`) se quisermos escolher a data depois. |
| Vencimentos: padrão esconde pagas de meses anteriores | Lista não cresce sem fim; "Mostrar histórico completo" exibe tudo. |
| Selo âmbar até 3 dias (`DIAS_ALERTA`) | Mockup: "em 2 dias" âmbar, "7 dias" cinza. Ajustável. |
| Cor vermelha de "vencido" (`#B3261E`) | Não existe no mockup; escolhida com contraste AA. Tokens definitivos na Etapa 8. |
| Cores de categorias fora do mockup | O mockup só define Espaço/Alimentação/Fotografia; as demais foram escolhidas na mesma família. |
| RHF com resolver próprio | Stack pede RHF + Zod; evita adicionar `@hookform/resolvers`. |
| `devIndicators: false` | Em qualquer canto ele cobria algo no mobile (selo, Config ou abas). Erros continuam no overlay. |

## Testes

- **parcelas.test.ts** — entrada 0; 1 parcela só; arredondamento (1.000/3, 100/7, entrada com centavos, N × R$ 0,01, valor máximo); **propriedade em 3.000 combinações** (soma exata, diferença ≤ 1 centavo, extras nas primeiras); datas (virada de ano, dia 31 → fev 28/29, dia diferente); 15 validações; termos de contrato salvo e detecção de mudança.
- **dinheiro-datas.test.ts** — parse pt-BR (válidos e inválidos), formatação BRL, datas civis, hoje em SP, soma de meses, formatos.
- **contrato-resumo-form.test.ts** — pago/falta/%/próxima, quitado, % arredonda pra baixo, aceita `Prisma.Decimal`; status e prazos; formulário (conversão, 10 erros, ida-e-volta da edição); categorias = enum do Prisma.
- **escopo.test.ts** — agora cobre **leituras e escritas**: todo `where`/`create` leva o `casamentoId`; escritas por id usam id **e** casamento; regras de edição (não encontrado, bloqueio por pagamento, só nome, regeração); marcar/desmarcar; teste falha se surgir função nova sem cobertura.
- **contratos.db.test.ts (Neon, rollback)** — criar (soma conferida com `SUM` do Postgres, datas fim de mês), arredondamento no banco, outro casamento **não** edita/paga/remove, dataPagamento grava/limpa, regeração/bloqueio/renome, remoção em cascata, nada sobra no banco.
- **seed.db.test.ts** — ajustado para não depender dos e-mails placeholder (que já foram trocados via `usuario:acesso`).
