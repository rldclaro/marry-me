# Etapa 5 — Visão Geral · Implementação

> Spec: `docs/00-spec.md` (seções 6, 9, 11). Visual: `docs/mockups/visao-geral-desktop.html` e `visao-geral-mobile.html`.
> Conceitos: `01-conceitos.md`.

## O que foi feito

1. **Cálculo puro** `calcularVisaoGeral` (`src/lib/visao-geral.ts`): custo total, já pago, falta, % pago, próximo vencimento, pendentes ordenadas, próximos 30 dias, vencidas, Orçamento vs Real e gastos por categoria. Tudo em `Decimal`.
2. **Carregador** `carregarVisaoGeral` (`src/server/visao-geral.ts`): busca escopada (casamento + contratos com parcelas) → cálculo.
3. **Tela Visão Geral** (`/`), somente leitura, seguindo os mockups:
   - cabeçalho "Painel do casamento / Nosso Casamento" (fonte Fraunces do mockup) + cartão da data com contagem (ou "defina a data");
   - 4 KPIs (2×2 no mobile, com rótulos curtos como no mockup);
   - **Orçamento vs Real** (novo — não há mockup): planejado, real, disponível/acima da meta, barra, **alerta vermelho de estouro**; sem orçamento → "Defina seu orçamento";
   - barra "Pagamento do casamento" com gradiente rosé;
   - próximos vencimentos (5 primeiros, vencidas em vermelho, "Ver todos" → `/vencimentos`, clique abre o contrato);
   - gastos por categoria (barras relativas à maior + total).
4. **Mobile:** Gastos por categoria aparece no fim da Visão Geral (spec §8: "Categorias vive dentro da Visão Geral").
5. **`/categorias`** (desktop) deixou de ser placeholder: mostra o mesmo bloco.

## Arquivos

```
src/lib/visao-geral.ts                      cálculo puro
src/server/visao-geral.ts                   carregador escopado
src/app/(app)/page.tsx                      Visão Geral
src/app/(app)/categorias/page.tsx           Categorias (desktop)
src/components/visao-geral/                 cartao, cabecalho-painel, kpis, orcamento-vs-real,
                                            progresso-pagamento, proximos-vencimentos, gastos-por-categoria
src/app/layout.tsx, globals.css             fonte Fraunces (--font-display), tons accent-2/3, sombra
```

## Decisões

| Decisão | Motivo |
|---|---|
| Próximo vencimento inclui parcelas **vencidas** | Definição pedida: "menor data entre parcelas não pagas". Uma vencida é a mais urgente; aparece com selo vermelho. |
| Empate de data → ordem alfabética do fornecedor | Resultado determinístico (não "pula" entre recarregamentos). |
| Orçamento `0` = não definido | Meta zero não faz sentido e evitaria divisão por zero. |
| Igual à meta **não** é estouro | Estouro = real > planejado (1 centavo acima já alerta). |
| Orçamento vs Real em cartão próprio, entre KPIs e barra | Não existe no mockup; usa os mesmos componentes e cores de status. |
| Categoria desconhecida → "Outros" | Robustez (não deve acontecer: o enum do banco garante). |
| Próximos vencimentos: 5 itens, sem botão "Pagar" | Spec: Visão Geral é somente leitura. Pagar fica em Vencimentos e no Contrato. |
| Fonte Fraunces | É a do título nos mockups da Visão Geral; via `next/font` (sem dependência nova). |
| Link "defina a data"/"defina seu orçamento" → `/configuracoes` | É onde esses dados serão editáveis (Etapa 6). |

## Testes

- **visao-geral.test.ts** (unit): fórmulas de cada KPI num cenário tipo mockup; % arredonda pra baixo; próximo = menor data não paga; vencida vira a próxima; vence hoje ≠ vencida; janela 30 dias (30 entra, 31 não); empate determinístico; tudo pago; sem contratos (sem divisão por zero); Orçamento vs Real (nulo, zero, dentro, exatamente na meta, 1 centavo acima, muito acima, Prisma.Decimal); categorias (soma, ordem, empate, barra relativa, soma = total, categoria inválida); precisão com 1.000 parcelas de R$ 0,10.
- **visao-geral.db.test.ts** (Neon, rollback): dois casamentos reais; KPIs de A corretos (inclui entrada e parcela paga), próximo vencimento, categorias, **estouro** de orçamento; o contrato gigante de B **não** aparece em A; B sem orçamento → `null`; nada sobra no banco.
