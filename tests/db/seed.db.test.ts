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

  // Os e-mails do seed são placeholders e podem ter sido trocados pelo `npm run usuario:acesso`;
  // por isso conferimos a ESTRUTURA (2 membros, papéis, nomes, hash), não os e-mails.
  it("o casamento tem 2 membros (1 OWNER + 1 PARCEIRO) com os nomes do seed e senha em hash scrypt", async () => {
    const ms = await prisma.membership.findMany({
      where: { casamentoId: SEED_CASAMENTO.id },
      include: { user: { select: { nome: true, senhaHash: true } } },
    });
    expect(ms).toHaveLength(2);
    const porNome = Object.fromEntries(ms.map((m) => [m.user.nome, m.papel]));
    expect(porNome).toEqual(Object.fromEntries(SEED_USERS.map((u) => [u.nome, u.papel])));
    for (const m of ms) expect(m.user.senhaHash).toMatch(/^scrypt\$/);
  });

  it("Decimal volta como Prisma.Decimal (sem Float) — round-trip de leitura", async () => {
    const [linha] = await prisma.$queryRaw<Array<{ v: unknown }>>`SELECT 1234567890.12::numeric(12,2) AS v`;
    expect(linha.v).toBeInstanceOf(Prisma.Decimal);
    expect(String(linha.v)).toBe("1234567890.12");
  });
});
