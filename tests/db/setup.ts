// Carrega o .env (recurso nativo do Node) só para os testes de banco. Não imprime nada.
import { existsSync } from "node:fs";

if (!process.env.DATABASE_URL && existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL ausente — os testes de banco precisam do .env (string POOLED do Neon).");
}
