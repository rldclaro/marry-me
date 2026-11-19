// Ponto de entrada do seed: `npm run db:seed` (executado pelo Node com type stripping nativo).
import { PrismaClient } from "@prisma/client";
import { hashSenha } from "../src/lib/senha.ts";
import { executarSeed } from "./seed-dados.ts";

const prisma = new PrismaClient();

try {
  const resultado = await executarSeed(prisma, { senha: process.env.SEED_SENHA, hash: hashSenha });
  console.log(`Seed OK — casamento ${resultado.casamentoId}`);
  for (const u of resultado.usuarios) console.log(`  ${u.papel.padEnd(8)} ${u.email}`);
} catch (erro) {
  console.error("Seed falhou:", erro);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
