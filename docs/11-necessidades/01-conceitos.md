# Etapa 11 — Necessidades e Inclusos: conceitos

## 1. As duas entidades

```
Necessidade  { id, casamentoId, nome, categoria?, status: ABERTO | COBERTO }
ItemIncluso  { id, contratoId, descricao, categoria?, quantidade?, necessidadeId? }
```

- **Necessidade** é o que o casamento **precisa**: "Mesas e cadeiras", "Iluminação", "DJ ou banda"… Pertence ao `Casamento`.
- **ItemIncluso** é o que um **contrato inclui**, por exemplo "Mesas para 150 pessoas" no contrato do Espaço.
  - Pertence ao `Contrato`, e por ele ao casamento. Por isso não tem `casamentoId` próprio.
  - O escopo é sempre `contrato: { casamentoId }`.
- **Vínculo:** um item pode **cobrir** uma necessidade (`necessidadeId`). É assim que o app sabe o que já está resolvido e o que ainda é **lacuna**.
- **Categoria:** é opcional nas duas entidades e reaproveita as mesmas categorias dos contratos.

## 2. Status derivado

> A necessidade está **COBERTA** quando existe **pelo menos um** item incluso vinculado a ela. Senão, está **EM ABERTO**.

Ninguém marca "coberta" à mão: o status é **consequência** dos vínculos. Dois cuidados garantem isso:

1. **A tela calcula o status pelos vínculos** (`statusDerivado`), lendo os itens. Ela nunca mostra um valor desatualizado.
2. **A coluna `status` do banco é ressincronizada** (`sincronizarStatusNecessidades`) na mesma transação de toda escrita que mexe em vínculos:
   - criar, editar ou remover um item incluso;
   - remover um contrato, já que os itens dele vão junto, em cascata.

   A coluna fica útil para consultas e relatórios. O teste de banco confere que coluna e vínculos **sempre batem**.

Exemplos:
- **Dois fornecedores cobrem "Som":** ao tirar um, continua coberta. Ao tirar os dois, volta a "em aberto".
- **Necessidade removida:** os itens que a cobriam **continuam no contrato**, só ficam sem vínculo (`ON DELETE SET NULL`).

## 3. Segurança entre casamentos

Ao vincular um item a uma necessidade, o servidor confere que **a necessidade é do mesmo casamento**. Sem isso, alguém poderia mandar o id de uma necessidade de outro casal e marcá-la como coberta. O mesmo vale para o contrato: só se adicionam itens a contratos do próprio casamento.

## 4. Catálogo padrão

Como o checklist, todo casamento novo já nasce com **20 necessidades comuns**: mesas e cadeiras, cozinha, buffet, bolo, decoração, iluminação, som, DJ ou banda, fotografia, convites, celebrante e outras. Ver [src/lib/necessidades/template.ts](../../src/lib/necessidades/template.ts).

Para os casamentos que já existiam, há o comando `npm run necessidades:popular`. Ele é idempotente: quem já tem qualquer necessidade fica intocado.
