// Lista de convidados para imprimir (Ctrl+P → Salvar como PDF) e fazer a checagem no dia.
// Sem biblioteca de PDF: é HTML + CSS @media print (ver globals.css → .mm-impressao).
import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { obterCasamento } from "@/server/dados/casamento";
import { listarConvidados } from "@/server/dados/convidados";
import { agruparParaImpressao } from "@/lib/convidados/impressao";
import { nomeCasal } from "@/lib/casal";
import { BotoesImpressao } from "@/components/convidados/botoes-impressao";

export const metadata: Metadata = { title: "Lista de convidados · Marry Me" };

function Caixa({ marcada }: { marcada: boolean }) {
  return (
    <span role="img" aria-label={marcada ? "presente" : "a conferir"} className="mm-caixa inline-flex size-4 items-center justify-center rounded-[3px] border-[1.5px] border-texto text-[11px] leading-none font-bold">
      {marcada ? "✓" : ""}
    </span>
  );
}

export default async function ImprimirConvidadosPage() {
  const { ctx } = await exigirContextoDaPagina();
  const [casamento, convidados] = await Promise.all([obterCasamento(prisma, ctx), listarConvidados(prisma, ctx)]);
  const grupos = agruparParaImpressao(convidados);
  const pessoas = grupos.reduce((n, g) => n + g.pessoas, 0);
  const hoje = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

  return (
    <div className="mm-impressao flex max-w-3xl flex-col gap-5">
      <BotoesImpressao />

      <header>
        <h1 className="text-[22px] font-bold">Lista de convidados</h1>
        <p className="text-sm text-suave">
          {casamento ? nomeCasal(casamento.nomeNoivo1, casamento.nomeNoivo2) : ""} · {pessoas} {pessoas === 1 ? "pessoa" : "pessoas"} · gerada em {hoje}
        </p>
        <p className="text-xs text-suave">Confirmados e pendentes; os recusados não entram.</p>
      </header>

      {grupos.length === 0 ? (
        <p className="text-sm text-suave">Nenhum convidado para imprimir.</p>
      ) : (
        grupos.map((g) => (
          <section key={g.grupo} className="break-inside-avoid-page">
            <h2 className="mb-1 flex justify-between border-b-2 border-texto pb-1 text-sm font-bold break-after-avoid">
              <span>{g.grupo}</span>
              <span className="font-normal tabular-nums">
                {g.pessoas} {g.pessoas === 1 ? "pessoa" : "pessoas"}
              </span>
            </h2>
            <table className="w-full border-collapse text-sm">
              <thead className="sr-only">
                <tr>
                  <th>Check</th>
                  <th>Convidado</th>
                  <th>Pessoas</th>
                  <th>Mesa</th>
                  <th>Observação</th>
                </tr>
              </thead>
              <tbody>
                {g.convidados.map((c) => (
                  <tr key={c.id} className="break-inside-avoid border-b border-borda">
                    <td className="w-7 py-1.5 align-top">
                      <Caixa marcada={c.presente} />
                    </td>
                    <td className="py-1.5 align-top">
                      {c.nome}
                      {c.status === "PENDENTE" && <span className="ml-1.5 text-xs text-suave">(pendente)</span>}
                    </td>
                    <td className="w-16 py-1.5 text-right align-top tabular-nums">{c.quantidade}</td>
                    <td className="w-20 py-1.5 pl-3 align-top">{c.mesa ? `Mesa ${c.mesa}` : ""}</td>
                    <td className="py-1.5 pl-3 align-top text-xs text-texto-2">{c.observacao ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))
      )}
    </div>
  );
}
