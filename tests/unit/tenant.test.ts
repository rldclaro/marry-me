import { describe, expect, it, vi } from "vitest";
import { AcessoNegadoError, exigirCasamentoAtual, getCasamentoAtual } from "@/server/tenant";
import type { DbClient } from "@/server/db";

function dbMembership(resultado: { casamentoId: string; papel: "OWNER" | "PARCEIRO" } | null) {
  const findFirst = vi.fn(async (_args: unknown) => resultado);
  return { db: { membership: { findFirst } } as unknown as Pick<DbClient, "membership">, findFirst };
}

describe("getCasamentoAtual", () => {
  it.each([[null], [undefined], [{}], [{ user: null }], [{ user: { id: null } }], [{ user: { id: "" } }]])(
    "sessão sem usuário (%j) → null, sem consultar o banco",
    async (sessao) => {
      const { db, findFirst } = dbMembership({ casamentoId: "c1", papel: "OWNER" });
      expect(await getCasamentoAtual(sessao as never, db)).toBeNull();
      expect(findFirst).not.toHaveBeenCalled();
    },
  );

  it("busca a membership SEMPRE pelo userId da sessão", async () => {
    const { db, findFirst } = dbMembership({ casamentoId: "c1", papel: "OWNER" });
    await getCasamentoAtual({ user: { id: "u1" } }, db);
    expect(findFirst).toHaveBeenCalledTimes(1);
    expect(findFirst.mock.calls[0][0]).toMatchObject({ where: { userId: "u1" } });
  });

  it("retorna userId, casamentoId e papel", async () => {
    const { db } = dbMembership({ casamentoId: "c1", papel: "PARCEIRO" });
    expect(await getCasamentoAtual({ user: { id: "u1" } }, db)).toEqual({
      userId: "u1",
      casamentoId: "c1",
      papel: "PARCEIRO",
    });
  });

  it("usuário sem membership → null", async () => {
    const { db } = dbMembership(null);
    expect(await getCasamentoAtual({ user: { id: "u1" } }, db)).toBeNull();
  });
});

describe("exigirCasamentoAtual", () => {
  it("sem sessão → AcessoNegadoError NAO_AUTENTICADO", async () => {
    const { db } = dbMembership(null);
    await expect(exigirCasamentoAtual(null, db)).rejects.toMatchObject({ motivo: "NAO_AUTENTICADO" });
  });

  it("sem casamento → AcessoNegadoError SEM_CASAMENTO", async () => {
    const { db } = dbMembership(null);
    const p = exigirCasamentoAtual({ user: { id: "u1" } }, db);
    await expect(p).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(p).rejects.toMatchObject({ motivo: "SEM_CASAMENTO" });
  });

  it("com casamento → retorna o contexto", async () => {
    const { db } = dbMembership({ casamentoId: "c1", papel: "OWNER" });
    expect((await exigirCasamentoAtual({ user: { id: "u1" } }, db)).casamentoId).toBe("c1");
  });
});
