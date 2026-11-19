# Etapa 9 — Checklist: conceitos

## 1. O que é uma Tarefa

Uma linha do checklist: **"Contratar cerimonialista"**, na fase **12 meses antes**, concluída ou não.

```
Tarefa { id, casamentoId, fase, titulo, concluida = false, ordem }
```

- `casamentoId`: como todo dado do casal, a tarefa pertence a um **Casamento** (o tenant), e não a um usuário. Bárbara e Rildo veem e marcam as mesmas tarefas.
- `fase`: um **enum** (lista fechada de valores) chamado `FaseChecklist`, com 8 fases, da mais distante para a mais próxima:
  `DOZE_MESES → DEZ_MESES → OITO_MESES → SEIS_MESES → QUATRO_MESES → DOIS_MESES → UM_MES → NA_SEMANA`.
  Usar enum em vez de texto livre impede que alguém grave "12meses" ou "doze" por engano: o banco recusa.
- `ordem`: a posição dentro da fase (0, 1, 2…). Tarefa nova vai para o fim da fase: `max(ordem) + 1`.

## 2. Migração aditiva

A migração `20261119180000_checklist` só **cria** coisas novas: o tipo `FaseChecklist`, a tabela `Tarefa`, um índice e a chave estrangeira. Ela não altera nem apaga nada do que já existia. Um teste lê o SQL e falha se aparecer `DROP`, `TRUNCATE`, `DELETE`, `UPDATE` ou `ALTER TABLE` em outra tabela.

`ON DELETE CASCADE`: se um casamento for excluído, as tarefas dele vão junto, como já acontece com os contratos.

## 3. Template padrão e semeadura

**Template** é a lista de 33 tarefas sugeridas, em [src/lib/checklist/template.ts](../../src/lib/checklist/template.ts). As de 12 e 10 meses vêm do mockup.

**Semear** é gravar o template no banco para um casamento. Acontece em dois momentos:

1. **Casamento novo (onboarding):** `criarCasamentoInicial` cria o casamento e, **na mesma transação**, as 33 tarefas. Ou dá tudo certo, ou nada é gravado.
2. **Casamentos que já existiam:** `npm run checklist:popular`.

A semeadura é **idempotente**: se o casamento já tem **qualquer** tarefa, ela não faz nada. Rodar duas vezes não duplica, e um checklist que o casal já editou nunca é sobrescrito.

## 4. Progresso

`calcularProgresso` conta o total, as concluídas e as que faltam, e calcula o percentual **arredondado para baixo**. Assim a tela só mostra 100% quando tudo está feito, e 199 de 200 aparece como 99%, nunca como 100%.

Na tela, o contador de cada fase (`4/5`) sempre conta **todas** as tarefas da fase. Os filtros só escondem linhas e não mudam os números.

## 5. Fase "agora"

Com a data do casamento definida, o chip da fase atual ganha o "· agora". A fase atual é **a última que já começou**. Exemplo, com casamento em 10/10/2027:

| hoje | fase |
|---|---|
| antes de 10/12/2026 | 12 meses (mesmo se faltar mais de um ano) |
| a partir de 10/12/2026 | 10 meses |
| a partir de 03/10/2027 (7 dias antes) | na semana |
| depois de 10/10/2027 | nenhuma |

Sem data definida, nenhum chip fica destacado.

## 6. Atualização otimista

Ao clicar na caixinha, ela muda **na hora** (`useOptimistic` do React), e o servidor grava em seguida. Se a gravação falhar, a tela volta ao estado real quando a página recarrega os dados.
