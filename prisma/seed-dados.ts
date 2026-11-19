// Dados e lógica do seed — separados do ponto de entrada (seed.ts) para serem testáveis sem banco.
//
// Garantias:
// - Idempotente: rodar N vezes produz o mesmo estado (usa upsert com chaves fixas).
// - Não destrutivo: nunca apaga nada e não sobrescreve dados já editados
//   (Casamento e Membership existentes ficam intactos).
// - Senha: só é (re)definida se SEED_SENHA for informada; sem ela, contas novas recebem
//   uma senha aleatória descartada (ninguém loga até definirmos o fluxo na Etapa 2).
import { randomBytes } from "node:crypto";
import type { Papel, PrismaClient } from "@prisma/client";

export const SEED_CASAMENTO = {
  id: "seed-casamento-barbara-rildo",
  nomeNoivo1: "Bárbara",
  nomeNoivo2: "Rildo",
} as const;

export const SEED_USERS = [
  { nome: "Rildo", email: "rildo@marryme.local", papel: "OWNER" },
  { nome: "Bárbara", email: "barbara@marryme.local", papel: "PARCEIRO" },
] as const satisfies ReadonlyArray<{ nome: string; email: string; papel: Papel }>;

export type SeedDb = Pick<PrismaClient, "user" | "casamento" | "membership">;

export interface SeedOpcoes {
  /** Senha em texto puro (ex.: process.env.SEED_SENHA). Opcional. */
  senha?: string;
  hash: (senha: string) => Promise<string>;
}

export interface SeedResultado {
  casamentoId: string;
  usuarios: Array<{ id: string; email: string; papel: Papel }>;
}

export async function executarSeed(db: SeedDb, opcoes: SeedOpcoes): Promise<SeedResultado> {
  const senhaInformada = opcoes.senha && opcoes.senha.length > 0 ? opcoes.senha : undefined;

  const casamento = await db.casamento.upsert({
    where: { id: SEED_CASAMENTO.id },
    create: { ...SEED_CASAMENTO },
    update: {},
  });

  const usuarios: SeedResultado["usuarios"] = [];
  for (const u of SEED_USERS) {
    const senhaHashCriacao = await opcoes.hash(senhaInformada ?? randomBytes(32).toString("base64url"));
    const user = await db.user.upsert({
      where: { email: u.email },
      create: { nome: u.nome, email: u.email, senhaHash: senhaHashCriacao },
      update: senhaInformada ? { senhaHash: senhaHashCriacao } : {},
    });

    await db.membership.upsert({
      where: { userId_casamentoId: { userId: user.id, casamentoId: casamento.id } },
      create: { userId: user.id, casamentoId: casamento.id, papel: u.papel },
      update: {},
    });

    usuarios.push({ id: user.id, email: user.email, papel: u.papel });
  }

  return { casamentoId: casamento.id, usuarios };
}
