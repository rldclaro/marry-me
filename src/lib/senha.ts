// Hash de senha com scrypt nativo do Node (sem dependência externa).
// Formato armazenado: scrypt$N$r$p$<saltBase64>$<hashBase64>
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const N = 16384; // custo (2^14)
const R = 8;
const P = 1;
const KEYLEN = 64;
const SALT_BYTES = 16;

function derivar(senha: string, salt: Buffer, keylen: number, opts: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(senha, salt, keylen, opts, (err, chave) => (err ? reject(err) : resolve(chave)));
  });
}

export async function hashSenha(senha: string): Promise<string> {
  if (senha.length === 0) throw new Error("Senha vazia não é permitida.");
  const salt = randomBytes(SALT_BYTES);
  const chave = await derivar(senha, salt, KEYLEN, { N, r: R, p: P });
  return ["scrypt", N, R, P, salt.toString("base64"), chave.toString("base64")].join("$");
}

export async function verificarSenha(senha: string, armazenado: string): Promise<boolean> {
  const partes = armazenado.split("$");
  if (partes.length !== 6 || partes[0] !== "scrypt") return false;
  const [, nStr, rStr, pStr, saltB64, hashB64] = partes;
  const n = Number(nStr);
  const r = Number(rStr);
  const p = Number(pStr);
  if (![n, r, p].every((v) => Number.isInteger(v) && v > 0)) return false;

  const salt = Buffer.from(saltB64, "base64");
  const esperado = Buffer.from(hashB64, "base64");
  if (salt.length === 0 || esperado.length === 0) return false;

  const chave = await derivar(senha, salt, esperado.length, { N: n, r, p });
  return timingSafeEqual(chave, esperado);
}
