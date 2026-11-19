// Popula com o checklist padrão os casamentos que ainda NÃO têm nenhuma tarefa.
// Não destrutivo e idempotente: quem já tem tarefas fica intocado; rodar de novo não duplica nada.
//
//   npm run checklist:popular            → grava
//   npm run checklist:popular -- --seco  → só mostra quantos seriam populados
import { PrismaClient } from "@prisma/client";
import { popularCasamentosSemChecklist } from "../src/server/checklist/semear.ts";

const seco = process.argv.includes("--seco");
const prisma = new PrismaClient();
try {
  const r = await popularCasamentosSemChecklist(prisma, { seco });
  const verbo = seco ? "seriam criadas" : "criadas";
  console.log(`${r.casamentos} casamento(s) sem checklist · ${r.tarefasCriadas} tarefa(s) ${verbo}.`);
} catch (erro) {
  console.error("Falhou:", erro);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
