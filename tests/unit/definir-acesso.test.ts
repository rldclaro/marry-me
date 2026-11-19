import { describe, expect, it } from "vitest";
import { definirAcesso } from "@/server/usuarios/definir-acesso";
import { fakeUserDb, hashFalso } from "./_fakes";

const base = () =>
  fakeUserDb([
    { id: "u1", nome: "Rildo", email: "rildo@marryme.local", senhaHash: "antigo" },
    { id: "u2", nome: "Bárbara", email: "barbara@marryme.local", senhaHash: "antigo" },
  ]);

describe("definirAcesso", () => {
  it("troca e-mail e senha de um usuário existente", async () => {
    const { db, rows } = base();
    const r = await definirAcesso(db, { emailAtual: "rildo@marryme.local", emailNovo: "Rildo@Real.com", senha: "senha-nova-1" }, hashFalso);
    expect(r).toEqual({ ok: true, email: "rildo@real.com", trocouEmail: true, trocouSenha: true });
    expect(rows.get("u1")).toMatchObject({ email: "rildo@real.com", senhaHash: "hash(senha-nova-1)" });
    expect(rows.get("u2")?.senhaHash).toBe("antigo"); // o outro não muda
  });

  it("só senha: mantém o e-mail", async () => {
    const { db, rows } = base();
    const r = await definirAcesso(db, { emailAtual: "barbara@marryme.local", senha: "outra-senha" }, hashFalso);
    expect(r).toMatchObject({ ok: true, trocouEmail: false, trocouSenha: true });
    expect(rows.get("u2")?.email).toBe("barbara@marryme.local");
  });

  it("recusa e-mail novo que já pertence a outro usuário", async () => {
    const { db, rows } = base();
    const r = await definirAcesso(db, { emailAtual: "rildo@marryme.local", emailNovo: "barbara@marryme.local" }, hashFalso);
    expect(r.ok).toBe(false);
    expect(rows.get("u1")?.email).toBe("rildo@marryme.local");
  });

  it.each([
    [{ emailAtual: "ninguem@x.com", senha: "12345678" }],
    [{ emailAtual: "rildo@marryme.local" }],
    [{ emailAtual: "rildo@marryme.local", senha: "curta" }],
    [{ emailAtual: "" }],
  ])("recusa entrada inválida %j sem alterar nada", async (entrada) => {
    const { db, rows } = base();
    const antes = JSON.stringify([...rows.values()]);
    expect((await definirAcesso(db, entrada, hashFalso)).ok).toBe(false);
    expect(JSON.stringify([...rows.values()])).toBe(antes);
  });
});
