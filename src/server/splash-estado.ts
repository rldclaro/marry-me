// Estado da splash a partir da sessão (sem depender do NextAuth — testável contra o banco).
import type { DbClient } from "./db.ts";
import { getCasamentoAtual, type SessaoLike } from "./tenant.ts";
import { obterCasamento } from "./dados/casamento.ts";
import { estadoDoSplash, type EstadoSplash } from "../lib/splash.ts";

export async function estadoSplashPara(db: DbClient, session: SessaoLike): Promise<EstadoSplash> {
  const ctx = await getCasamentoAtual(session, db);
  if (!ctx) return { tipo: "marca" };
  return estadoDoSplash(await obterCasamento(db, ctx));
}
