import { describe, expect, it, vi } from "vitest";
import { autenticar } from "@/server/auth/autenticar";
import { fakeUserDb, verificarFalso } from "./_fakes";

const base = [{ id: "u1", nome: "Rildo", email: "rildo@x.com", senhaHash: "hash(senha-certa)" }];

describe("autenticar (login)", () => {
  it("retorna o usuário (sem o hash) com e-mail e senha corretos", async () => {
    const { db } = fakeUserDb(base);
    const u = await autenticar(db, { email: "rildo@x.com", senha: "senha-certa" }, verificarFalso);
    expect(u).toEqual({ id: "u1", nome: "Rildo", email: "rildo@x.com" });
    expect(u).not.toHaveProperty("senhaHash");
  });

  it("normaliza o e-mail (espaços e maiúsculas)", async () => {
    const { db } = fakeUserDb(base);
    const u = await autenticar(db, { email: "  RILDO@X.com ", senha: "senha-certa" }, verificarFalso);
    expect(u?.id).toBe("u1");
  });

  it("senha errada → null", async () => {
    const { db } = fakeUserDb(base);
    expect(await autenticar(db, { email: "rildo@x.com", senha: "errada" }, verificarFalso)).toBeNull();
  });

  it("e-mail inexistente → null, mas ainda roda a verificação (tempo constante)", async () => {
    const { db } = fakeUserDb(base);
    const verificar = vi.fn(verificarFalso);
    expect(await autenticar(db, { email: "ninguem@x.com", senha: "qualquer" }, verificar)).toBeNull();
    expect(verificar).toHaveBeenCalledTimes(1);
  });

  it.each([
    [undefined],
    [{}],
    [{ email: "nao-e-email", senha: "x" }],
    [{ email: "rildo@x.com", senha: "" }],
    [{ email: "rildo@x.com", senha: 123 }],
  ])("entrada inválida %j → null sem consultar o banco", async (entrada) => {
    const { db } = fakeUserDb(base);
    const spy = vi.spyOn(db.user, "findUnique");
    expect(await autenticar(db, entrada, verificarFalso)).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });
});
