// Uso (PowerShell), rodado por VOCÊ no seu terminal — a senha não aparece em lugar nenhum:
//
//   $env:ACESSO_EMAIL_ATUAL = "rildo@marryme.local"
//   $env:ACESSO_EMAIL_NOVO  = "seu-email@exemplo.com"   # opcional
//   $env:ACESSO_SENHA       = "sua-senha-forte"         # opcional (mín. 8)
//   npm run usuario:acesso
//   Remove-Item Env:ACESSO_SENHA                          # limpa da sessão
import { PrismaClient } from "@prisma/client";
import { definirAcesso } from "../src/server/usuarios/definir-acesso.ts";

const vazioParaUndefined = (v: string | undefined) => (v && v.trim() ? v : undefined);

const prisma = new PrismaClient();
try {
  const r = await definirAcesso(prisma, {
    emailAtual: process.env.ACESSO_EMAIL_ATUAL ?? "",
    emailNovo: vazioParaUndefined(process.env.ACESSO_EMAIL_NOVO),
    senha: vazioParaUndefined(process.env.ACESSO_SENHA),
  });
  if (r.ok) {
    console.log(`OK — ${r.email}${r.trocouEmail ? " (e-mail trocado)" : ""}${r.trocouSenha ? " (senha definida)" : ""}`);
  } else {
    console.error(`Não alterado: ${r.erro}`);
    process.exitCode = 1;
  }
} finally {
  await prisma.$disconnect();
}
