import { describe, expect, it } from "vitest";
import { hashSenha, verificarSenha } from "@/lib/senha";

describe("senha (scrypt nativo)", () => {
  it("gera hash no formato scrypt$N$r$p$salt$hash e nunca guarda a senha em texto", async () => {
    const h = await hashSenha("segredo-123");
    expect(h).toMatch(/^scrypt\$16384\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(h).not.toContain("segredo-123");
  });

  it("usa salt aleatório (mesma senha → hashes diferentes)", async () => {
    expect(await hashSenha("x")).not.toBe(await hashSenha("x"));
  });

  it("verifica a senha correta e rejeita a errada", async () => {
    const h = await hashSenha("certa");
    expect(await verificarSenha("certa", h)).toBe(true);
    expect(await verificarSenha("errada", h)).toBe(false);
  });

  it("rejeita hash malformado sem lançar erro", async () => {
    expect(await verificarSenha("a", "")).toBe(false);
    expect(await verificarSenha("a", "bcrypt$1$2$3$4$5")).toBe(false);
    expect(await verificarSenha("a", "scrypt$abc$8$1$c2FsdA==$aGFzaA==")).toBe(false);
  });

  it("recusa senha vazia", async () => {
    await expect(hashSenha("")).rejects.toThrow();
  });
});
