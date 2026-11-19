// Estado da splash a partir de dados REAIS (Neon), dentro de transação desfeita.
import { afterAll, describe, expect, it } from "vitest";
import { Prisma, PrismaClient } from "@prisma/client";
import { estadoSplashPara } from "@/server/splash-estado";

const prisma = new PrismaClient();
afterAll(() => prisma.$disconnect());

class Rollback extends Error {}

describe("estado da splash (Neon, rollback)", () => {
  it("sem sessão / sem casamento → marca; com casal → monograma com os primeiros nomes do MEU casamento", async () => {
    await expect(
      prisma.$transaction(
        async (tx: Prisma.TransactionClient) => {
          const novo = (r: string) =>
            tx.user.create({ data: { nome: r, email: `${r}-${crypto.randomUUID()}@splash.local`, senhaHash: "x" } });

          expect(await estadoSplashPara(tx, null)).toEqual({ tipo: "marca" });

          const semCasamento = await novo("solo");
          expect(await estadoSplashPara(tx, { user: { id: semCasamento.id } })).toEqual({ tipo: "marca" });

          const dono = await novo("dono");
          await tx.casamento.create({
            data: { nomeNoivo1: "Bárbara Souza", nomeNoivo2: "Rildo Claro", memberships: { create: { userId: dono.id, papel: "OWNER" } } },
          });
          const outro = await novo("outro");
          await tx.casamento.create({
            data: { nomeNoivo1: "Outra", nomeNoivo2: "Pessoa", memberships: { create: { userId: outro.id, papel: "OWNER" } } },
          });

          expect(await estadoSplashPara(tx, { user: { id: dono.id } })).toEqual({ tipo: "monograma", nome1: "Bárbara", nome2: "Rildo" });
          expect(await estadoSplashPara(tx, { user: { id: outro.id } })).toEqual({ tipo: "monograma", nome1: "Outra", nome2: "Pessoa" });
          throw new Rollback();
        },
        { timeout: 30_000, maxWait: 10_000 },
      ),
    ).rejects.toBeInstanceOf(Rollback);

    expect(await prisma.user.count({ where: { email: { endsWith: "@splash.local" } } })).toBe(0);
  });
});
