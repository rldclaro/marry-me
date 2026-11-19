// Checklist (Etapa 9) contra o Postgres REAL (Neon), sempre dentro de transação DESFEITA no final.
// Foco: template semeado no onboarding e isolamento por casamentoId também para Tarefa.
import { afterAll, describe, expect, it } from "vitest";
import { Prisma, PrismaClient } from "@prisma/client";
import { getCasamentoAtual } from "@/server/tenant";
import { criarCasamentoInicial } from "@/server/onboarding";
import { semearChecklist } from "@/server/checklist/semear";
import { atualizarTarefa, criarTarefa, listarTarefas, marcarTarefa, removerTarefa } from "@/server/dados/tarefas";
import { calcularProgresso } from "@/lib/checklist/progresso";
import { tarefasDoTemplate } from "@/lib/checklist/template";

const prisma = new PrismaClient();
afterAll(() => prisma.$disconnect());

type Tx = Prisma.TransactionClient;
class Rollback extends Error {}
async function emTransacaoDesfeita(fn: (tx: Tx) => Promise<void>) {
  await expect(
    prisma.$transaction(
      async (tx) => {
        await fn(tx);
        throw new Rollback();
      },
      { timeout: 40_000, maxWait: 10_000 },
    ),
  ).rejects.toBeInstanceOf(Rollback);
}

/** Usuário + casamento criado pelo onboarding (já com o checklist padrão). */
async function casal(tx: Tx, rotulo: string) {
  const email = `${rotulo}-${crypto.randomUUID().slice(0, 8)}@checklist.local`;
  const user = await tx.user.create({ data: { nome: rotulo, email, senhaHash: "x" }, select: { id: true } });
  const r = await criarCasamentoInicial(tx, user.id, { nomeNoivo1: `${rotulo}1`, nomeNoivo2: `${rotulo}2`, dataCasamento: null, orcamentoPlanejado: null });
  if (!r.ok) throw new Error("onboarding falhou");
  return (await getCasamentoAtual({ user: { id: user.id } }, tx))!;
}

describe("checklist (Neon, rollback)", () => {
  it("onboarding cria o casamento JÁ com as 33 tarefas do template, todas pendentes e na ordem", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const ctx = await casal(tx, "A");
      const tarefas = await listarTarefas(tx, ctx);
      expect(tarefas.map((t) => [t.fase, t.titulo, t.ordem])).toEqual(tarefasDoTemplate().map((t) => [t.fase, t.titulo, t.ordem]));
      expect(calcularProgresso(tarefas)).toEqual({ total: 33, concluidas: 0, faltam: 33, percentual: 0 });

      // idempotente: semear de novo não duplica
      expect(await semearChecklist(tx, ctx.casamentoId)).toBe(0);
      expect(await tx.tarefa.count({ where: { casamentoId: ctx.casamentoId } })).toBe(33);
    });
  });

  it("casamento existente SEM tarefas recebe o template; com tarefas, fica intocado", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const antigo = await tx.casamento.create({ data: { nomeNoivo1: "X", nomeNoivo2: "Y" }, select: { id: true } });
      expect(await semearChecklist(tx, antigo.id)).toBe(33);

      const editado = await tx.casamento.create({ data: { nomeNoivo1: "W", nomeNoivo2: "Z" }, select: { id: true } });
      await tx.tarefa.create({ data: { casamentoId: editado.id, fase: "UM_MES", titulo: "Só esta", ordem: 0 } });
      expect(await semearChecklist(tx, editado.id)).toBe(0);
      expect(await tx.tarefa.findMany({ where: { casamentoId: editado.id }, select: { titulo: true } })).toEqual([{ titulo: "Só esta" }]);
    });
  });

  it("criar, editar, marcar e remover no próprio casamento", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const ctx = await casal(tx, "A");
      const { id } = await criarTarefa(tx, ctx, { titulo: "Transporte dos noivos", fase: "UM_MES" });
      let t = (await listarTarefas(tx, ctx)).find((x) => x.id === id)!;
      expect(t).toMatchObject({ fase: "UM_MES", ordem: 3, concluida: false }); // fim da fase (template tem 3)

      expect(await marcarTarefa(tx, ctx, id, true)).toBe(true);
      expect(await atualizarTarefa(tx, ctx, id, { titulo: "Carro dos noivos", fase: "NA_SEMANA" })).toBe(true);
      t = (await listarTarefas(tx, ctx)).find((x) => x.id === id)!;
      expect(t).toMatchObject({ titulo: "Carro dos noivos", fase: "NA_SEMANA", ordem: 3, concluida: true });
      expect(calcularProgresso(await listarTarefas(tx, ctx))).toMatchObject({ total: 34, concluidas: 1 });

      expect(await removerTarefa(tx, ctx, id)).toBe(true);
      expect(await listarTarefas(tx, ctx)).toHaveLength(33);
    });
  });

  it("ISOLAMENTO: o casamento A não lê nem altera as tarefas do B", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const A = await casal(tx, "A");
      const B = await casal(tx, "B");
      const tarefasB = await listarTarefas(tx, B);
      const alvo = tarefasB[0];

      // leitura: só as próprias
      const idsA = new Set((await listarTarefas(tx, A)).map((t) => t.id));
      expect(idsA.size).toBe(33);
      expect(tarefasB.some((t) => idsA.has(t.id))).toBe(false);

      // escrita com id do B, usando o contexto do A: "não encontrada", nada muda
      expect(await marcarTarefa(tx, A, alvo.id, true)).toBe(false);
      expect(await atualizarTarefa(tx, A, alvo.id, { titulo: "invadido", fase: "UM_MES" })).toBe(false);
      expect(await removerTarefa(tx, A, alvo.id)).toBe(false);
      expect(await tx.tarefa.findUnique({ where: { id: alvo.id } })).toMatchObject({
        casamentoId: B.casamentoId,
        titulo: alvo.titulo,
        fase: alvo.fase,
        concluida: false,
      });

      // criar no A não aparece no B
      await criarTarefa(tx, A, { titulo: "Só do A", fase: "DOZE_MESES" });
      expect((await listarTarefas(tx, B)).map((t) => t.titulo)).not.toContain("Só do A");
      expect(await listarTarefas(tx, B)).toHaveLength(33);
    });
  });
});
