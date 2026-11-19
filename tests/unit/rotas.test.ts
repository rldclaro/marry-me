import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ehRotaPublica } from "@/lib/rotas";

// O Next exige o `config` literal no proxy.ts (análise estática), então lemos do arquivo.
const fonteProxy = readFileSync(join(process.cwd(), "src", "proxy.ts"), "utf8");
const matcherLiteral = fonteProxy.match(/matcher:\s*\[\s*"([^"]+)"\s*\]/)?.[1];
const config = { matcher: [JSON.parse(`"${matcherLiteral}"`) as string] };

describe("rotas públicas (proxy)", () => {
  it.each([
    ["/login", true],
    ["/cadastro", true],
    ["/", false],
    ["/contratos", false],
    ["/configuracoes", false],
    ["/primeiro-acesso", false],
    ["/loginx", false],
  ])("%s pública? %s", (p, esperado) => {
    expect(ehRotaPublica(p)).toBe(esperado);
  });
});

describe("matcher do proxy", () => {
  const re = new RegExp(`^${config.matcher[0]}$`);
  it.each([
    ["/", true],
    ["/contratos", true],
    ["/login", true], // passa pelo proxy, mas é liberada por ehRotaPublica
    ["/api/auth/session", false],
    ["/_next/static/chunk.js", false],
    ["/favicon.ico", false],
  ])("%s passa pelo proxy? %s", (p, esperado) => {
    expect(re.test(p)).toBe(esperado);
  });
});
