# Etapa 5 — Conceitos

## 1. Dados derivados (nada é salvo)

A Visão Geral **não tem tabela própria**. Cada número é calculado na hora, a partir dos
contratos e parcelas do casamento:

| KPI | Fórmula |
|---|---|
| Custo total (custo real) | soma do `valorTotal` de todos os contratos |
| Já pago | soma das `entradas` + soma das parcelas com `pago = true` |
| Falta pagar | custo total − já pago |
| % pago | já pago ÷ custo total, arredondado **para baixo** (só mostra 100% quando quitou de verdade) |
| Próximo vencimento | parcela **não paga** com a **menor data** (inclui as vencidas — são as mais urgentes) |

Por que não salvar esses totais? Porque eles **envelhecem**: toda vez que um contrato muda ou
uma parcela é paga, um total salvo teria de ser atualizado — e um esquecimento deixaria a tela
mentindo. Calculando na hora, o número está sempre certo. Para um casal (dezenas de contratos,
centenas de parcelas), o custo é desprezível.

## 2. Orçamento planejado × custo real

- **Planejado** (`Casamento.orcamentoPlanejado`) = a meta que vocês definem.
- **Real** = custo total dos contratos.
- **Diferença** = planejado − real. Positiva → "Disponível"; negativa → "Acima da meta".
- **Estouro** = real **maior** que planejado. Exatamente igual **não** é estouro; 1 centavo acima, é.

Sem orçamento definido (`null`), o cartão convida: "Defina seu orçamento" — o primeiro acesso
(Etapa 6) vai preencher esse valor.

## 3. Função pura + carregador

```
banco ──► carregarVisaoGeral (server)  ──► calcularVisaoGeral (pura)  ──► tela
           busca escopada por casamento      só matemática
```

- `calcularVisaoGeral` (em `src/lib/`) recebe listas e devolve números. Não sabe de banco: dá para
  testar dezenas de cenários em milissegundos.
- `carregarVisaoGeral` (em `src/server/`) só busca os dados **do casamento atual** (via as funções
  escopadas) e chama a função pura.

## 4. Barras relativas

Em "Gastos por categoria", a barra mostra cada categoria em relação à **maior** (a maior ocupa a
barra inteira), como no mockup. Assim dá para comparar as categorias entre si de relance — o
"quanto do total" aparece no número ao lado.
