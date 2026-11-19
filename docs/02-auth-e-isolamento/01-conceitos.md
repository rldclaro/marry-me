# Etapa 2 — Conceitos

## 1. Autenticação × autorização

- **Autenticação** = "quem é você?" → login com e-mail e senha.
- **Autorização** = "o que você pode ver/fazer?" → aqui: só os dados do **seu** casamento.

O NextAuth cuida da primeira. A segunda é nossa: o `getCasamentoAtual`.

## 2. NextAuth v5 com Credentials + JWT

- **Provider Credentials**: login por e-mail/senha que *nós* validamos (função `authorize`). O NextAuth só chama nossa função e, se ela devolver um usuário, cria a sessão.
- **Sessão em JWT**: em vez de guardar a sessão numa tabela, o NextAuth grava um **token assinado e criptografado** num cookie `httpOnly` (o JavaScript da página não consegue ler). A cada requisição o servidor abre o token e sabe quem é você — sem consultar o banco.
- **`AUTH_SECRET`**: a chave usada para assinar/criptografar esse cookie. Se vazar, alguém poderia forjar sessões — por isso fica no `.env`, nunca no código.
- Colocamos o `id` do usuário no token (`token.sub`) e o expomos em `session.user.id`. É só isso que a sessão carrega de importante.

## 3. Server Actions

Funções marcadas com `"use server"` que o formulário chama direto (`<form action={entrar}>`).
Rodam **no servidor**, então podem falar com o banco com segurança. Combinadas com
`useActionState` (React 19), devolvem erros para a tela sem precisar escrever uma API.

## 4. O helper `getCasamentoAtual(session)` — a "porta" do tenant

```
sessão (userId)  ──►  getCasamentoAtual  ──►  { userId, casamentoId, papel }  ──►  consultas
```

- Recebe a sessão, busca a **Membership** do usuário e devolve o **contexto do casamento** (ou `null`).
- Toda função de dados (`src/server/dados/`) **exige** esse contexto como parâmetro e coloca
  `casamentoId` no `where`. Não existe função que liste contratos "de todo mundo".
- O contexto tem uma **marca de tipo** (*brand*): o TypeScript reclama se alguém tentar montar
  `{ casamentoId: "..." }` à mão e passar para essas funções. A forma natural é passar pelo helper.

## 5. Por que `findFirst({ id, casamentoId })` e não `findUnique({ id })`

`findUnique({ where: { id } })` acharia o contrato de **qualquer** casamento se alguém adivinhar
ou trocar o id na URL. Com `findFirst({ where: { id, casamentoId } })`, um id de outro casamento
simplesmente "não existe" para você — retorna `null`, igual a um id inválido (não revela nada).

## 6. Proteções do login

- **Normalização do e-mail**: `" Rildo@X.com "` vira `"rildo@x.com"` — evita contas duplicadas por maiúsculas/espaços.
- **Tempo constante**: se o e-mail não existe, ainda gastamos o tempo de verificar uma senha. Sem isso, um atacante mediria o tempo de resposta para descobrir quais e-mails estão cadastrados.
- **Mensagem genérica**: "E-mail ou senha inválidos" — nunca diz qual dos dois errou.

## 7. Teste com rollback (transação desfeita)

Para testar o isolamento no Postgres de verdade sem sujar o banco:

1. abrimos uma **transação**;
2. criamos dois casamentos de teste, com contratos e parcelas;
3. conferimos que A não vê B (e vice-versa);
4. lançamos um erro de propósito → o Postgres **desfaz tudo** (*rollback*).

Resultado: o teste exercita SQL real, mas nada é gravado — e nada precisa ser apagado.
