// Estado da splash para quem está abrindo o app (monograma do casal ou só a marca).
import { cache } from "react";
import { auth } from "@/auth";
import { prisma } from "./db.ts";
import { estadoSplashPara } from "./splash-estado.ts";
import type { EstadoSplash } from "../lib/splash.ts";

/** Para o layout raiz (uma vez por requisição). Falhas nunca derrubam a página: viram "só a marca". */
export const obterEstadoSplash = cache(async (): Promise<EstadoSplash> => {
  try {
    const session = await auth();
    if (!session?.user?.id) return { tipo: "marca" };
    return await estadoSplashPara(prisma, session);
  } catch {
    return { tipo: "marca" };
  }
});
