// Popula com o catálogo padrão os casamentos que ainda NÃO têm nenhuma necessidade.
// Não destrutivo e idempotente: quem já tem necessidades fica intocado; rodar de novo não duplica.
//
//   npm run necessidades:popular            → grava
//   npm run necessidades:popular -- --seco  → só mostra quantos seriam populados
import { PrismaClient } from "@prisma/client";
import { popularCasamentosSemNecessidades } from "../src/server/necessidades/semear.ts";

const seco = process.argv.includes("--seco");
const prisma = new PrismaClient();
try {
  const r = await popularCasamentosSemNecessidades(prisma, { seco });
  console.log(`${r.casamentos} casamento(s) sem necessidades · ${r.necessidadesCriadas} necessidade(s) ${seco ? "seriam criadas" : "criadas"}.`);
} catch (erro) {
  console.error("Falhou:", erro);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
