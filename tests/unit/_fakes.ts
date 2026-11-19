// Fakes em memória compartilhados pelos testes unitários.
import type { DbClient } from "../../src/server/db.ts";

export type UserRow = { id: string; nome: string; email: string; senhaHash: string };

/** Tabela User falsa: findUnique por email/id, create (com unique de email) e update. */
export function fakeUserDb(inicial: UserRow[] = []) {
  const rows = new Map(inicial.map((u) => [u.id, { ...u }]));
  let seq = rows.size;
  const porEmail = (email: string) => [...rows.values()].find((u) => u.email === email);
  const projetar = (u: UserRow | undefined, select?: Record<string, boolean>) =>
    u && select ? Object.fromEntries(Object.keys(select).map((k) => [k, u[k as keyof UserRow]])) : (u ?? null);

  const user = {
    findUnique: async ({ where, select }: { where: { email?: string; id?: string }; select?: Record<string, boolean> }) =>
      projetar(where.email !== undefined ? porEmail(where.email) : rows.get(where.id!), select),
    create: async ({ data, select }: { data: Omit<UserRow, "id">; select?: Record<string, boolean> }) => {
      if (porEmail(data.email)) throw Object.assign(new Error("Unique constraint"), { code: "P2002" });
      const novo = { id: `u${++seq}`, ...data };
      rows.set(novo.id, novo);
      return projetar(novo, select);
    },
    update: async ({ where, data, select }: { where: { id: string }; data: Partial<UserRow>; select?: Record<string, boolean> }) => {
      const atual = rows.get(where.id);
      if (!atual) throw new Error("not found");
      const novo = { ...atual, ...data };
      rows.set(novo.id, novo);
      return projetar(novo, select);
    },
  };

  return { db: { user } as unknown as Pick<DbClient, "user">, rows };
}

export const hashFalso = async (s: string) => `hash(${s})`;
export const verificarFalso = async (s: string, h: string) => h === `hash(${s})`;

/**
 * DB "gravador": qualquer db.<model>.<metodo>(args) é registrado e devolve [] / null.
 * Serve para inspecionar exatamente quais filtros cada consulta usou.
 */
export function dbGravador(respostas: Record<string, unknown> = {}) {
  const chamadas: Array<{ model: string; metodo: string; args: any }> = [];
  const padrao = (metodo: string) => {
    if (metodo === "findMany") return [];
    if (metodo === "updateMany" || metodo === "deleteMany") return { count: 1 };
    if (metodo === "create" || metodo === "update") return { id: "gerado" };
    return null;
  };
  const db = new Proxy({}, {
    get: (_t, model: string) =>
      new Proxy({}, {
        get: (_t2, metodo: string) => async (args: unknown) => {
          chamadas.push({ model, metodo, args });
          const chave = `${model}.${metodo}`;
          return chave in respostas ? respostas[chave] : padrao(metodo);
        },
      }),
  });
  return { db: db as unknown as DbClient, chamadas };
}
