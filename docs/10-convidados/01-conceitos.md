# Etapa 10 — Convidados: conceitos

## 1. O que é um Convidado

```
Convidado { id, casamentoId, nome, grupo, quantidade = 1, status = PENDENTE, mesa?, presente = false, observacao? }
```

- Uma linha pode ser **uma pessoa** ("Tio Carlos") ou **um convite com várias** ("Família Silva", `quantidade = 4`). Todas as contas usam **pessoas** (a soma de `quantidade`), não linhas.
- `grupo` é **texto livre** ("Amigos do casal", "Pais da noiva"…). Para somar, o app ignora maiúsculas, acentos e espaços sobrando, então "Família" e " familia " caem no mesmo grupo.
- `status` é o **RSVP**: `PENDENTE`, `CONFIRMADO` ou `RECUSADO` (um enum: o banco recusa outro valor).
- `presente` é o **check-in** no dia do casamento. `mesa` e `observacao` são opcionais.
- Pertence ao `Casamento`, como todo dado do casal, e a migração é **aditiva**: só cria a tabela nova.

## 2. Custo por pessoa

```
custo total do casamento = soma do valor total dos contratos (o mesmo "custo real" da Visão Geral)

pessoas previstas = pendentes + confirmados   (RECUSADOS ficam fora de todas as contas)

custo por pessoa (principal)   = custo total ÷ pessoas previstas  → planejamento
custo por confirmado (secund.) = custo total ÷ pessoas CONFIRMADAS → quanto cada presença confirmada "custa"
```

- **Sem divisão por zero:** com 0 pessoas, ou 0 confirmados, o valor fica `null` e a tela mostra "—".
- **Dinheiro em `Decimal`:** o resultado é arredondado em centavos, meio para cima. R$ 100 ÷ 3 dá R$ 33,33, sem os erros do `0.1 + 0.2` do JavaScript.
- Na tela, o valor aparece sem centavos, como no mockup (R$ 583). Por dentro, a conta usa os centavos.

## 3. Custo por grupo

```
custo do grupo = custo total × pessoas previstas do grupo ÷ pessoas previstas
```

Isso é o mesmo que `custo por pessoa × pessoas do grupo`, só que sem arredondar o valor por pessoa antes de multiplicar.

Exemplo do mockup: R$ 104.900 com 180 pessoas.
- **Arredondando antes:** R$ 583 × 50 = R$ 29.150, ou seja, R$ 11 a mais só por causa do arredondamento.
- **Do jeito que o app faz:** R$ 29.138,89.

Assim a soma dos grupos fecha com o custo total. A barra de cada grupo é proporcional ao **maior** grupo, que fica com 100%.

## 4. CSV sem biblioteca

CSV é texto com uma linha por registro e as células separadas por vírgula. O app tem um leitor próprio, em [src/lib/convidados/csv.ts](../../src/lib/convidados/csv.ts), que segue a especificação do formato (RFC 4180):

- **Separador:** detectado pelo cabeçalho. Pode ser `,`, `;` (o Excel em português salva assim) ou tab.
- **Aspas:** um campo entre aspas pode conter separador, quebra de linha e aspas duplicadas: `"Pais ""da"" noiva"` vira `Pais "da" noiva`.
- **Quebras de linha e BOM:** aceita `\n`, `\r\n` e `\r`, e ignora o BOM, o caractere invisível que o Excel põe no começo de arquivos UTF-8.
- **Cabeçalho obrigatório:** `nome` e `grupo`. `quantidade` (vazio vira 1) e `status` (vazio vira PENDENTE) são opcionais. As colunas podem vir em qualquer ordem.
- **Mesma validação:** cada linha passa pela **mesma** regra do formulário da tela.
  - Linha inválida é **ignorada** e aparece no resumo com o número da linha e o motivo.
  - Linha totalmente vazia é só pulada.
- **Escopo:** o CSV **nunca** escolhe o casamento. Uma coluna `casamentoId` no arquivo é ignorada, e o `casamentoId` sempre vem do usuário logado.

## 5. Imprimir sem biblioteca de PDF

A página `/convidados/imprimir` é HTML comum. O navegador já transforma qualquer página em PDF (Ctrl+P → "Salvar como PDF"). O CSS `@media print` vale **só no papel**:

- **O que some:** menu, barra de abas, splash e botões (`print:hidden`).
- **Cores:** o papel sai sempre preto no branco, mesmo com o app no modo escuro.
- **Quebras de página:** `break-inside: avoid` evita cortar um convidado ou um título de grupo no meio da página.

A lista vem agrupada por grupo (A→Z), com um quadradinho por convidado para marcar à caneta, e já sai marcado quem fez check-in no app. Os **recusados não entram**.
