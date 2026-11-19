# Etapa 1 — Conceitos

Explicação didática das ideias usadas nesta etapa. Leia antes do `02-implementacao.md`.

---

## 1. Tenant (multi-tenant)

**Tenant** = "o dono de um conjunto de dados". No Marry Me, o tenant é o **Casamento**.

- Contratos, parcelas (e depois tarefas etc.) pertencem a **um Casamento**, nunca direto a uma pessoa.
- As pessoas (`User`) se ligam ao casamento por uma tabela intermediária, a **Membership** ("participação"), que diz o **papel** de cada um: `OWNER` (quem criou) ou `PARCEIRO`.

```
User ──< Membership >── Casamento ──< Contrato ──< Parcela
```

(`──<` = "um para muitos".)

Por que assim? Hoje é um casal só, mas se um dia o app virar público, cada casal é um tenant
separado e **nenhuma consulta** pode misturar dados de casamentos diferentes. Por isso toda
tabela de dados tem (direta ou indiretamente) um `casamentoId`.

## 2. Prisma: schema, client, migração e seed

- **Schema** (`prisma/schema.prisma`): a "planta" do banco escrita na linguagem do Prisma — models (tabelas), campos, tipos, relações.
- **Prisma Client**: código TypeScript **gerado** a partir do schema (`npx prisma generate`). É ele que você usa no app: `prisma.contrato.findMany(...)`, com autocomplete e tipos.
- **Migração**: um arquivo SQL versionado que transforma o banco de um estado para o próximo. Fica em `prisma/migrations/<data>_<nome>/migration.sql`. O Prisma registra no banco (tabela `_prisma_migrations`) quais já foram aplicadas, para nunca aplicar duas vezes.
- **Seed** ("semente"): script que coloca dados iniciais no banco (aqui: o casamento e os dois usuários).

## 3. Por que dinheiro é `Decimal` e nunca `Float`

`Float` é um número binário aproximado. Em JavaScript:

```js
0.1 + 0.2 // 0.30000000000000004  😱
```

Com dinheiro isso vira centavo sumindo ou sobrando. `Decimal(12,2)` guarda o número **exato**
com até 12 dígitos, sendo 2 depois da vírgula (até R$ 9.999.999.999,99). No código usamos
`Prisma.Decimal` / `decimal.js`, que fazem conta decimal exata.

## 4. Neon: conexão *pooled* × *direta*

O Neon dá duas URLs para o mesmo banco:

| | URL | Usada por | Por quê |
|---|---|---|---|
| **Pooled** | host com `-pooler` → `DATABASE_URL` | o app (Vercel/serverless) | Na Vercel cada requisição pode abrir uma conexão nova. O *pooler* (PgBouncer) reaproveita poucas conexões reais para muitas requisições — sem ele o banco "estoura" o limite de conexões. |
| **Direta** | sem `-pooler` → `DIRECT_URL` | só o Prisma Migrate | Migrações precisam de recursos de sessão (ex.: *advisory locks*) que o pooler não garante. |

No schema isso fica: `url = env("DATABASE_URL")` e `directUrl = env("DIRECT_URL")`.
O Prisma escolhe sozinho: Client usa `url`, Migrate usa `directUrl`.

## 5. Idempotência

Uma operação é **idempotente** quando rodar 1 ou 10 vezes dá o mesmo resultado.
O seed usa **upsert** ("update or insert"): *se existe, atualiza (aqui: não mexe em nada); se não existe, cria*.
Assim, rodar o seed de novo **não duplica** o casamento nem apaga o que você já editou.

## 6. Hash de senha (scrypt)

Nunca se guarda senha em texto. Guarda-se um **hash**: uma "impressão digital" de mão única
(dá pra conferir uma senha contra ele, mas não dá pra voltar do hash para a senha).

- **Salt**: bytes aleatórios misturados à senha antes do hash. Faz duas pessoas com a mesma senha terem hashes diferentes.
- **scrypt**: algoritmo propositalmente "caro" (gasta CPU e memória), o que torna ataques de força bruta lentos. Já vem no Node (`node:crypto`), por isso não precisamos do pacote `bcryptjs`.

## 7. Testes em duas camadas

- **`npm test` (unit)**: rápidos, sem rede, sem banco. Rodam sempre (inclusive antes do build). Testam o schema e a lógica do seed usando um **banco falso em memória** (um objeto que imita o Prisma).
- **`npm run test:db` (integração)**: conectam no Neon de verdade e **só leem**, para confirmar que a migração e o seed ficaram certos no banco real.

## 8. TypeScript rodando direto no Node

Desde o Node 22.18/23.6, o Node executa arquivos `.ts` "apagando" os tipos (*type stripping*).
Por isso o seed roda com `node prisma/seed.ts`, sem precisar do `tsx`. A regra: os `import`s
entre arquivos `.ts` precisam da extensão (`./seed-dados.ts`).
