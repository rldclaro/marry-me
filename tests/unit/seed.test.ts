// Testes da lógica do seed com um banco FALSO em memória (sem rede).
import { describe, expect, it } from "vitest";
import { SEED_CASAMENTO, SEED_USERS, executarSeed, type SeedDb } from "../../prisma/seed-dados.ts";

type Row = Record<string, unknown>;

/** Simula os upserts do Prisma o suficiente para o seed. */
function bancoFalso() {
  const casamentos = new Map<string, Row>();
  const users = new Map<string, Row>(); // por email
  const memberships = new Map<string, Row>(); // por `${userId}|${casamentoId}`
  let seq = 0;

  const db = {
    casamento: {
      upsert: async ({ where, create, update }: { where: { id: string }; create: Row; update: Row }) => {
        const atual = casamentos.get(where.id);
        const novo = atual ? { ...atual, ...update } : { ...create };
        casamentos.set(where.id, novo);
        return novo;
      },
    },
    user: {
      upsert: async ({ where, create, update }: { where: { email: string }; create: Row; update: Row }) => {
        const atual = users.get(where.email);
        const novo = atual ? { ...atual, ...update } : { id: `user-${++seq}`, ...create };
        users.set(where.email, novo);
        return novo;
      },
    },
    membership: {
      upsert: async ({ where, create, update }: {
        where: { userId_casamentoId: { userId: string; casamentoId: string } };
        create: Row; update: Row;
      }) => {
        const k = `${where.userId_casamentoId.userId}|${where.userId_casamentoId.casamentoId}`;
        const atual = memberships.get(k);
        const novo = atual ? { ...atual, ...update } : { id: `m-${++seq}`, ...create };
        memberships.set(k, novo);
        return novo;
      },
    },
  };

  return { db: db as unknown as SeedDb, casamentos, users, memberships };
}

const hashFalso = async (s: string) => `hash(${s})`;

describe("dados do seed", () => {
  it("1 casamento: Bárbara & Rildo", () => {
    expect(SEED_CASAMENTO.nomeNoivo1).toBe("Bárbara");
    expect(SEED_CASAMENTO.nomeNoivo2).toBe("Rildo");
  });

  it("2 users com e-mails distintos, um OWNER e um PARCEIRO", () => {
    expect(SEED_USERS).toHaveLength(2);
    expect(new Set(SEED_USERS.map((u) => u.email)).size).toBe(2);
    expect(SEED_USERS.map((u) => u.papel).sort()).toEqual(["OWNER", "PARCEIRO"]);
  });
});

describe("executarSeed", () => {
  it("cria 1 casamento, 2 users e 2 memberships ligando ambos ao casamento", async () => {
    const f = bancoFalso();
    const r = await executarSeed(f.db, { hash: hashFalso });

    expect(f.casamentos.size).toBe(1);
    expect(f.users.size).toBe(2);
    expect(f.memberships.size).toBe(2);
    for (const m of f.memberships.values()) expect(m.casamentoId).toBe(SEED_CASAMENTO.id);
    expect(r.casamentoId).toBe(SEED_CASAMENTO.id);
    expect(r.usuarios.map((u) => u.papel).sort()).toEqual(["OWNER", "PARCEIRO"]);
  });

  it("é idempotente: rodar 2x não duplica nada", async () => {
    const f = bancoFalso();
    await executarSeed(f.db, { hash: hashFalso });
    await executarSeed(f.db, { hash: hashFalso });
    expect([f.casamentos.size, f.users.size, f.memberships.size]).toEqual([1, 2, 2]);
  });

  it("não sobrescreve dados do casamento já editados", async () => {
    const f = bancoFalso();
    await executarSeed(f.db, { hash: hashFalso });
    f.casamentos.set(SEED_CASAMENTO.id, { ...f.casamentos.get(SEED_CASAMENTO.id), orcamentoPlanejado: "80000.00" });
    await executarSeed(f.db, { hash: hashFalso });
    expect(f.casamentos.get(SEED_CASAMENTO.id)?.orcamentoPlanejado).toBe("80000.00");
  });

  it("sem SEED_SENHA: senha aleatória na criação e NÃO troca a senha de quem já existe", async () => {
    const f = bancoFalso();
    await executarSeed(f.db, { hash: hashFalso });
    const antes = [...f.users.values()].map((u) => u.senhaHash);
    expect(new Set(antes).size).toBe(2); // aleatórias e distintas
    await executarSeed(f.db, { hash: hashFalso });
    expect([...f.users.values()].map((u) => u.senhaHash)).toEqual(antes);
  });

  it("com SEED_SENHA: grava o hash (nunca o texto puro)", async () => {
    const f = bancoFalso();
    await executarSeed(f.db, { senha: "minha-senha", hash: hashFalso });
    for (const u of f.users.values()) expect(u.senhaHash).toBe("hash(minha-senha)");
  });
});
