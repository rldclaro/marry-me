# Etapa 2 — Auth + isolamento · Implementação

> Spec: `docs/00-spec.md` (seções 4 e 12). Conceitos: `01-conceitos.md`.

## O que foi feito

1. **NextAuth v5** com provider Credentials (e-mail + senha) e sessão JWT — `src/auth.ts`.
2. **Cadastro** (`/cadastro`) e **login** (`/login`) com Server Actions + `useActionState` e validação Zod.
3. **`getCasamentoAtual(session)`** e `exigirCasamentoAtual(session)` — `src/server/tenant.ts`.
4. **Camada de dados escopada** (só leitura nesta etapa) — `src/server/dados/`.
5. **Página inicial provisória** mostrando o casamento e os membros do usuário logado + botão Sair.
6. **Script `npm run usuario:acesso`** para trocar e-mail placeholder / definir senha dos usuários do seed.
7. **Testes**: 74 unitários + 8 de integração (isolamento com rollback).

## Arquivos

```
src/auth.ts                              config NextAuth (Credentials + JWT + callbacks)
src/app/api/auth/[...nextauth]/route.ts  rotas internas do NextAuth
src/app/(auth)/actions.ts                server actions: entrar, cadastrar, sair
src/app/(auth)/layout.tsx                layout de login/cadastro (redireciona se já logado)
src/app/(auth)/login/…  cadastro/…       telas e formulários
src/app/(auth)/campo.tsx                 campo de formulário acessível
src/app/page.tsx                         página inicial provisória
src/lib/validacao/auth.ts                schemas Zod (login, cadastro, e-mail, senha)
src/server/db.ts                         Prisma Client único (pooled) + tipo DbClient
src/server/tenant.ts                     getCasamentoAtual / exigirCasamentoAtual
src/server/dados/casamento.ts            obterCasamento, listarMembros
src/server/dados/contratos.ts            listar/obter Contrato e Parcela
src/server/auth/autenticar.ts            regra de login (testável)
src/server/auth/cadastrar.ts             regra de cadastro (testável)
src/server/usuarios/definir-acesso.ts    regra do script de acesso
prisma/definir-acesso.ts                 ponto de entrada do script
tests/unit/…                             autenticar, cadastrar, tenant, escopo, definir-acesso
tests/db/isolamento.db.test.ts           isolamento no Neon com rollback
```

## Decisões

| Decisão | Motivo |
|---|---|
| Regras (login, cadastro, tenant) fora dos arquivos do NextAuth | Ficam testáveis com bancos falsos, sem subir o Next. |
| Formulários com `useActionState` (sem React Hook Form) | 2 formulários simples; validação real é no servidor (Zod). RHF entra onde agrega (Etapa 4) — o `@hookform/resolvers` **não** foi adicionado; se for preciso, peço antes. |
| Sem `proxy.ts` (antigo middleware) | A proteção real é no servidor: página chama `auth()` e redireciona; dados exigem `CasamentoAtual`. Um proxy seria só redirecionamento "otimista" — pode entrar no shell (Etapa 3) se quiser. |
| Cadastro **não** cria Casamento | Usuário novo cai em "ainda não faz parte de um casamento". Criar casamento = onboarding (Etapa 6); convite do parceiro = Configurações (Etapa 6). |
| Usuário com mais de um casamento → o mais antigo | Determinístico. Fase 1 assume 1 casamento por usuário. |
| Contexto com *brand* de tipo | Dificulta montar o contexto à mão e pular o helper. |
| Imports relativos com `.ts` em `src/server` e `src/lib` | Permite que scripts rodados direto pelo Node (seed, `usuario:acesso`) reusem as mesmas regras. |

## Como entrar com os usuários do seed

1. Coloque `AUTH_SECRET` no `.env` (veja o bloco de validação).
2. No **seu** terminal (PowerShell), para cada usuário:
   ```powershell
   $env:ACESSO_EMAIL_ATUAL = "rildo@marryme.local"
   $env:ACESSO_EMAIL_NOVO  = "seu-email-real@exemplo.com"
   $env:ACESSO_SENHA       = "uma-senha-forte"
   npm run usuario:acesso
   Remove-Item Env:ACESSO_SENHA, Env:ACESSO_EMAIL_NOVO, Env:ACESSO_EMAIL_ATUAL
   ```
   (Repita com `barbara@marryme.local`.) O script altera **só** aquele usuário e nunca imprime a senha.
3. `npm run dev` → `http://localhost:3000` → login.

> ⚠️ Depois de trocar os e-mails, o seed (`npm run db:seed`) criaria de novo usuários `@marryme.local`, porque ele procura por e-mail. Não rode o seed de novo sem necessidade — ou me peça para ajustá-lo.

## Testes

- **autenticar**: sucesso sem expor hash; normalização de e-mail; senha errada; e-mail inexistente ainda verifica (tempo constante); entradas inválidas não consultam o banco.
- **cadastrar**: cria com hash; e-mail duplicado (inclusive maiúsculas); corrida P2002; validação de cada campo.
- **tenant**: sessão vazia → `null` sem consultar; consulta sempre por `userId`; sem membership → `null`; `exigir…` lança o motivo certo.
- **escopo**: todas as funções de `src/server/dados/` filtram pelo `casamentoId` do contexto; `obter*` usam `findFirst` com id **e** casamento; teste falha se alguém adicionar função nova sem cobri-la.
- **definir-acesso**: troca e-mail/senha; não mexe no outro usuário; recusa e-mail ocupado e entradas inválidas.
- **isolamento (Neon)**: dois casamentos reais numa transação desfeita; A não vê contratos/parcelas/membros de B e vice-versa; sem membership → `null`; confirma que nada sobrou no banco.
