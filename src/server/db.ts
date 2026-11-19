// Instância única do Prisma Client (usa DATABASE_URL = pooled).
// Em dev o Next recarrega módulos; guardar no globalThis evita abrir N conexões.
import { PrismaClient, type Prisma } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = g.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prisma = prisma;

/** Aceita tanto o client normal quanto o `tx` de uma transação. */
export type DbClient = Prisma.TransactionClient;
