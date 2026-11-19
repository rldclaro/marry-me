import { describe, expect, it } from "vitest";
import { cadastrarUsuario } from "@/server/auth/cadastrar";
import { fakeUserDb, hashFalso } from "./_fakes";

const valido = { nome: " Bárbara ", email: "Barbara@X.com", senha: "12345678", confirmarSenha: "12345678" };

describe("cadastrarUsuario", () => {
  it("cria usuário com nome/e-mail normalizados e senha em hash", async () => {
    const { db, rows } = fakeUserDb();
    const r = await cadastrarUsuario(db, valido, hashFalso);
    expect(r).toEqual({ ok: true, usuario: { id: "u1", nome: "Bárbara", email: "barbara@x.com" } });
    expect(rows.get("u1")?.senhaHash).toBe("hash(12345678)");
  });

  it("recusa e-mail já cadastrado (sem diferenciar maiúsculas)", async () => {
    const { db } = fakeUserDb([{ id: "u9", nome: "B", email: "barbara@x.com", senhaHash: "h" }]);
    const r = await cadastrarUsuario(db, valido, hashFalso);
    expect(r).toEqual({ ok: false, erros: { email: "Este e-mail já está cadastrado." } });
  });

  it("trata corrida de unique (P2002) como e-mail em uso", async () => {
    const { db } = fakeUserDb();
    // findUnique não acha, mas o create falha com P2002 (outro cadastro entrou no meio)
    db.user.create = (async () => {
      throw Object.assign(new Error("dup"), { code: "P2002" });
    }) as never;
    const r = await cadastrarUsuario(db, valido, hashFalso);
    expect(r).toEqual({ ok: false, erros: { email: "Este e-mail já está cadastrado." } });
  });

  it.each([
    ["nome", { ...valido, nome: "   " }],
    ["email", { ...valido, email: "invalido" }],
    ["senha", { ...valido, senha: "curta", confirmarSenha: "curta" }],
    ["confirmarSenha", { ...valido, confirmarSenha: "diferente" }],
  ])("valida o campo %s", async (campo, entrada) => {
    const { db, rows } = fakeUserDb();
    const r = await cadastrarUsuario(db, entrada, hashFalso);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.erros)).toContain(campo);
    expect(rows.size).toBe(0);
  });
});
