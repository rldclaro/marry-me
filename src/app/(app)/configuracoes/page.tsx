import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { listarMembros } from "@/server/dados/casamento";
import { Cabecalho, EmConstrucao } from "@/components/shell/cabecalho";
import { sair } from "@/app/(auth)/actions";

export const metadata: Metadata = { title: "Configurações · Marry Me" };

export default async function ConfiguracoesPage() {
  const { ctx } = await exigirContextoDaPagina();
  const membros = await listarMembros(prisma, ctx);
  return (
    <>
      <Cabecalho titulo="Configurações" />
      <div className="flex flex-col gap-4">
        <EmConstrucao etapa="Etapa 6">
          <p>Casal e data, acesso compartilhado e tema.</p>
          <ul className="mt-3 flex flex-col gap-1">
            {membros.map((m) => (
              <li key={m.user.id}>
                {m.user.nome} · <span className="text-suave">{m.papel === "OWNER" ? "Dono(a)" : "Parceiro(a)"}</span>
              </li>
            ))}
          </ul>
        </EmConstrucao>
        <form action={sair}>
          <button
            type="submit"
            className="rounded-[10px] border border-borda bg-superficie px-4 py-2.5 text-sm font-medium text-texto-2 hover:bg-hover"
          >
            Sair
          </button>
        </form>
      </div>
    </>
  );
}
