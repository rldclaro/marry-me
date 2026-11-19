# Etapa 3 — Conceitos

## 1. Layouts e grupos de rotas no App Router

- Cada pasta em `src/app/` vira um pedaço da URL; o `page.tsx` dentro dela é a tela.
- `layout.tsx` "embrulha" todas as páginas da pasta (e subpastas). É onde fica o **shell** (sidebar/abas) — ele **não** recarrega quando você navega entre as abas, só o conteúdo muda.
- Pasta entre parênteses, como `(app)` e `(auth)`, é um **grupo de rotas**: organiza arquivos e permite layouts diferentes **sem** aparecer na URL. Assim `src/app/(app)/contratos/page.tsx` é só `/contratos`.

```
src/app/
  (auth)/   login, cadastro         → layout simples, sem shell
  (app)/    /, contratos, …         → layout com o shell
  primeiro-acesso/                  → logado, mas sem casamento
```

## 2. Server Components × Client Components

- Por padrão, componentes rodam **no servidor**: podem ler banco e sessão, e não mandam JavaScript para o navegador.
- Com `"use client"` no topo, o componente roda **também no navegador** e pode usar hooks (estado, cliques…).
- A sidebar e as abas são client components só por um motivo: `usePathname()` (saber a URL atual para destacar o item ativo). Os dados do casal vêm prontos do layout (servidor) via props.

## 3. Proxy (antigo middleware): proteção "otimista"

O `src/proxy.ts` roda **antes** de cada requisição. Ele só olha o cookie de sessão: se não há
sessão e a rota não é pública → manda para `/login`. É rápido e evita "piscar" telas privadas.

Mas ele é só a **primeira porta**. A proteção que vale continua no servidor:

1. toda página do app chama `exigirContextoDaPagina()` (sessão + casamento);
2. toda consulta exige o `CasamentoAtual` e filtra por `casamentoId`.

Por que não confiar só no proxy? Porque um erro no `matcher` (a lista de URLs que ele vigia)
abriria um buraco. Com as três camadas, um erro em uma não expõe dados.

Para o proxy ficar leve, a config do NextAuth foi dividida: `auth.config.ts` (só ler/assinar
o cookie, sem banco) e `auth.ts` (completa, com login via Prisma).

## 4. `cache()` do React

O layout e a página pedem a mesma coisa (sessão + casamento) na mesma requisição.
`cache(fn)` guarda o resultado **durante aquela requisição**: a segunda chamada reaproveita a
primeira — uma consulta ao banco em vez de duas. Na próxima requisição, começa do zero.

## 5. Responsivo com Tailwind

`md:` = "a partir de 768px de largura". Então:

- `hidden md:flex` → sidebar escondida no celular, visível no desktop;
- `md:hidden` → topo e abas só no celular.

`env(safe-area-inset-bottom)` dá espaço para a "barrinha" do iPhone não cobrir as abas.

## 6. Contagem regressiva no fuso certo

"Faltam N dias" compara **datas civis** (dia/mês/ano), não horários. "Hoje" é calculado no fuso
`America/Sao_Paulo`: às 23h30 de 11/06 em São Paulo (já 12/06 em UTC) ainda falta 1 dia.

## 7. `next/font`

Carrega as fontes do Google (Inter e Cormorant Garamond) **no build** e as serve do próprio
app — sem pedir nada ao Google quando o usuário abre a página. Já vem com o Next (sem dependência nova).
