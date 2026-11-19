# Etapa 6 — Conceitos

## 1. Onboarding (primeiro acesso)

Quem acabou de criar conta ainda não pertence a nenhum casamento. O guarda das páginas
(`exigirContextoDaPagina`) manda essa pessoa para `/primeiro-acesso`:

1. **Passo 1** — nomes, data e orçamento → cria o `Casamento` **e** a `Membership(OWNER)` numa
   única operação (as duas linhas nascem juntas ou nenhuma nasce).
2. **Passo 2 (opcional)** — convidar o parceiro → "Ir para o painel" leva à Visão Geral.

## 2. Convite com token

Um **token** é uma senha de uso único embutida no link: `https://…/convite/<token>`.

- É gerado com 32 bytes aleatórios (impossível de adivinhar).
- **No banco guardamos só o hash SHA-256** do token. Se alguém ler o banco, não consegue montar
  um link válido — é a mesma ideia de não guardar senhas em texto.
- Por isso o link aparece **uma única vez**, logo após gerar. Perdeu? Gere outro (o anterior deixa de valer).

## 3. Por que um convite nunca dá acesso a outro casamento

Ao aceitar, o servidor:

1. calcula o hash do token e encontra **a linha do convite** no banco;
2. pega o `casamentoId` **dessa linha** — nada no pedido do navegador escolhe o casamento;
3. confere se o **e-mail** de quem está logado é o mesmo do convite (link vazado não serve);
4. confere se a pessoa **não participa de outro casamento** (Fase 1: um por usuário);
5. confere validade (7 dias), se não foi **cancelado** nem **usado**;
6. marca o convite como usado **só se ainda estiver pendente** (um `update` condicional — dois
   cliques ao mesmo tempo não criam duas participações) e cria a `Membership(PARCEIRO)`.

Tudo dentro de uma **transação**.

## 4. Open redirect (e por que validamos o `?de=`)

Para o convidado voltar ao link depois de entrar, o login aceita `?de=/convite/…`. Sem cuidado,
um atacante mandaria `?de=https://site-falso.com` e o app redirecionaria a vítima para lá depois
do login. `destinoSeguro()` só aceita caminhos **internos** (começam com `/`, sem `//`, sem `\`).

## 5. Tema (accent) via variáveis CSS

As classes do Tailwind (`bg-accent`, `text-accent`…) leem a variável `--color-accent`. O layout do
app define essas variáveis com a paleta escolhida pelo casal — trocar o tema muda o app inteiro
sem mexer em nenhum componente. As cores de **status** (pago/vencido/a vencer) não mudam.

## 6. Contraste (WCAG)

Para texto ser legível, a razão de contraste entre texto e fundo deve ser ≥ **4,5:1** (nível AA).
As cores das bolinhas do mockup (azul, verde, dourado) ficam abaixo disso com texto branco; por
isso o app usa versões um pouco mais escuras da mesma cor. Os testes medem isso.
