# Etapa 4 — Conceitos

## 1. Por que fazer a conta em centavos

Dividir dinheiro "na mão" quase sempre sobra ou falta centavo:

```
R$ 1.000,00 ÷ 3 = 333,333…   →  333,33 × 3 = 999,99   (sumiu 1 centavo!)
```

A solução do service: transformar tudo em **centavos inteiros** e distribuir a sobra.

```
100.000 centavos ÷ 3  =  33.333  com resto 1
→ a 1ª parcela leva +1 centavo:  333,34 + 333,33 + 333,33 = 1.000,00 ✓
```

Regras que daí resultam (e que os testes verificam em 3.000 combinações aleatórias):

- `entrada + soma(parcelas) = valorTotal` — **exatamente**, sempre;
- duas parcelas nunca diferem em mais de R$ 0,01;
- os centavos extras ficam nas **primeiras** parcelas.

Nada disso passa por `float`: é tudo `Decimal` (decimal.js), que faz conta decimal exata.

## 2. Service puro (sem banco)

`src/lib/contratos/parcelas.ts` recebe os **termos** (valor, entrada, nº de parcelas, 1º
vencimento, dia do mês) e devolve a lista de parcelas. Não sabe nada de banco nem de tela.
Vantagens:

- testável em milissegundos, com centenas de casos;
- **o mesmo código** roda no navegador (prévia ao vivo no formulário) e no servidor (o que vale de verdade).

## 3. Datas de vencimento e o "dia 31"

A 1ª parcela vence na data informada; as seguintes, mês a mês, no **dia do vencimento**.
Se o mês não tem aquele dia, usamos o último dia do mês:

```
31/jan → 28/fev (29 em ano bissexto) → 31/mar → 30/abr
```

As datas são guardadas como **data civil** (sem hora), então não "andam" com o fuso.
O "hoje" usado para dizer "vence em 2 dias" ou "vencida" é calculado em `America/Sao_Paulo`.

## 4. Editar um contrato que já tem pagamentos

Se você muda valor, entrada, nº de parcelas ou datas, as parcelas precisam ser **regeradas**
(as antigas saem, entram as novas). Isso apagaria o registro de "pago" — por isso:

- **sem parcelas pagas** → pode mudar tudo; as parcelas são regeradas;
- **com parcelas pagas** → fornecedor e categoria podem mudar; os termos ficam bloqueados
  até você desmarcar os pagamentos.

## 5. Transação

Editar faz duas coisas: **lê** o contrato (para ver se há pagamentos) e **escreve**. Rodamos as
duas dentro de uma **transação**: ou tudo acontece, ou nada — e ninguém consegue marcar um
pagamento "no meio" e ser apagado pela regeração.

## 6. Server Actions com `bind`

O botão "Pagar" é um formulário que chama `alternarPagamento(parcelaId, pago)` no servidor.
`alternarPagamento.bind(null, id, true)` "pré-preenche" os argumentos — assim cada linha tem sua
própria ação, sem precisar de API nem de JavaScript extra. Depois, `revalidatePath` faz o Next
recarregar os dados das telas afetadas.

## 7. React Hook Form sem `@hookform/resolvers`

O RHF aceita um **resolver**: uma função que recebe os valores e devolve erros. Escrevemos um de
~10 linhas que chama a **mesma** função de validação usada no servidor
(`interpretarContratoForm`). Resultado: mensagens iguais nos dois lados e nenhuma dependência nova.

## 8. Por que valores trafegam como texto entre banco e tela

O Prisma tem a sua própria cópia interna do decimal.js. Misturar um `Prisma.Decimal` com um
`Decimal` do nosso código pode falhar silenciosamente (`instanceof` não reconhece). Por isso,
na fronteira usamos `valor.toString()` / `valor.toFixed(2)` — texto exato, sem perda.
