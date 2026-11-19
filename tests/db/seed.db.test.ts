// Integração contra o Neon — SOMENTE LEITURA. Confere o que o seed gravou.
// Pré-requisito: `npm run db:migrate:deploy` e `npm run db:seed`.
import { afterAll, describe, expect, it } from "vitest";
import { Prisma, PrismaClient } from "@prisma/client";
import { SEED_CASAMENTO, SEED_USERS } from "../../prisma/seed-dados.ts";

const prisma = new PrismaClient(); // usa DATABASE_URL (pooled)

afterAll(async () => {
  await prisma.$disconnect();
});

describe("banco — seed aplicado", () => {
  it("conecta pela URL pooled", () => {
    expect(process.env.DATABASE_URL).toContain("-pooler");
  });

  it("existe o casamento Bárbara & Rildo", async () => {
    const c = await prisma.casamento.findUnique({ where: { id: SEED_CASAMENTO.id } });
    expect(c).not.toBeNull();
    expect([c?.nomeNoivo1, c?.nomeNoivo2]).toEqual(["Bárbara", "Rildo"]);
  });

  it("os 2 users existem com senha em hash scrypt", async () => {
    const users = await prisma.user.findMany({ where: { email: { in: SEED_USERS.map((u) => u.email) } } });
    expect(users).toHaveLength(2);
    for (const u of users) expect(u.senhaHash).toMatch(/^scrypt\$/);
  });

  it("o casamento tem exatamente 1 OWNER e 1 PARCEIRO, com os papéis certos", async () => {
    const ms = await prisma.membership.findMany({
      where: { casamentoId: SEED_CASAMENTO.id },
      include: { user: { select: { email: true } } },
    });
    const porEmail = Object.fromEntries(ms.map((m) => [m.user.email, m.papel]));
    expect(porEmail).toEqual(Object.fromEntries(SEED_USERS.map((u) => [u.email, u.papel])));
  });

  it("Decimal volta como Prisma.Decimal (sem Float) — round-trip de leitura", async () => {
    const [linha] = await prisma.$queryRaw<Array<{ v: unknown }>>`SELECT 1234567890.12::numeric(12,2) AS v`;
    expect(linha.v).toBeInstanceOf(Prisma.Decimal);
    expect(String(linha.v)).toBe("1234567890.12");
  });
});
