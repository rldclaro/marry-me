// Configurações — docs/mockups/configuracoes.html
// O casal (→ editar) · Acesso compartilhado (membros + convite) · Tema do casal · Conta (Sair).
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/server/db";
import { exigirContextoDaPagina } from "@/server/pagina";
import { listarMembros, obterCasamento } from "@/server/dados/casamento";
import { obterConvitePendente } from "@/server/dados/convites";
import { MAX_MEMBROS } from "@/server/convites/token";
import { dataCivilSP, iniciaisCasal, nomeCasal } from "@/lib/casal";
import { dateParaCivil, formatarDataCurta, formatarDiaMes } from "@/lib/datas";
import { formatarBRL } from "@/lib/dinheiro";
import { ehTema } from "@/lib/temas";
import { Cabecalho } from "@/components/shell/cabecalho";
import { SeletorTema } from "@/components/casamento/seletor-tema";
import { SeletorAparencia } from "@/components/casamento/seletor-aparencia";
import { ConvidarParceiro } from "@/components/casamento/convidar-parceiro";
import { sair } from "@/app/(auth)/actions";
import { cancelarConviteAcao } from "./actions";

export const metadata: Metadata = { title: "Configurações · Marry Me" };

const CARD = "rounded-2xl border border-borda bg-superficie p-4";
const SECAO = "mx-1 mb-2 text-[11px] font-semibold tracking-[0.06em] text-suave uppercase";

export default async function ConfiguracoesPage() {
  const { ctx } = await exigirContextoDaPagina();
  const [casamento, membros, convite] = await Promise.all([
    obterCasamento(prisma, ctx),
    listarMembros(prisma, ctx),
    obterConvitePendente(prisma, ctx),
  ]);
  if (!casamento) return null;

  const civil = casamento.dataCasamento ? dateParaCivil(casamento.dataCasamento) : null;
  const ehOwner = ctx.papel === "OWNER";
  const podeConvidar = ehOwner && membros.length < MAX_MEMBROS;

  return (
    <div className="max-w-xl">
      <Cabecalho titulo="Configurações" />
      <div className="flex flex-col gap-[18px]">
        {/* O casal */}
        <section aria-labelledby="sec-casal">
          <h2 id="sec-casal" className={SECAO}>
            O casal
          </h2>
          <Link href="/configuracoes/casal" className={`${CARD} flex items-center gap-3 hover:border-accent/40`}>
            <div className="flex size-11 flex-none items-center justify-center rounded-full bg-accent text-[15px] font-semibold text-sobre-accent">
              {iniciaisCasal(casamento.nomeNoivo1, casamento.nomeNoivo2)}
            </div>
            <div className="min-w-0 flex-auto">
              <div className="truncate text-[15px] font-semibold">{nomeCasal(casamento.nomeNoivo1, casamento.nomeNoivo2)}</div>
              <div className="text-xs text-suave">
                {civil ? `Casamento em ${formatarDiaMes(civil)} ${civil.slice(0, 4)}` : "Data a definir"}
                {" · "}
                {casamento.orcamentoPlanejado ? `orçamento ${formatarBRL(casamento.orcamentoPlanejado.toString())}` : "orçamento a definir"}
              </div>
            </div>
            <span aria-hidden="true" className="text-suave">
              ›
            </span>
            <span className="sr-only">Editar dados do casal</span>
          </Link>
        </section>

        {/* Acesso compartilhado */}
        <section aria-labelledby="sec-acesso">
          <h2 id="sec-acesso" className={SECAO}>
            Acesso compartilhado
          </h2>
          <div className={`${CARD} flex flex-col gap-3`}>
            <ul className="flex flex-col gap-3">
              {membros.map((m) => (
                <li key={m.user.id} className="flex items-center gap-2.5">
                  <div className="flex size-[30px] flex-none items-center justify-center rounded-full bg-accent-suave text-xs font-semibold text-accent-texto">
                    {m.user.nome.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-auto truncate">
                    <span className="text-sm font-medium">{m.user.nome}</span>
                    {m.user.id === ctx.userId && <span className="text-xs text-suave"> · você</span>}
                  </div>
                  {m.papel === "OWNER" ? (
                    <span className="rounded-full bg-divisor px-2 py-0.5 text-[10px] font-semibold text-suave">owner</span>
                  ) : (
                    <span className="rounded-full bg-pago-suave px-2 py-0.5 text-[10px] font-semibold text-pago">ativo</span>
                  )}
                </li>
              ))}
              {convite && (
                <li className="flex items-center gap-2.5">
                  <div className="flex size-[30px] flex-none items-center justify-center rounded-full border border-dashed border-borda text-xs text-suave">
                    ?
                  </div>
                  <div className="min-w-0 flex-auto">
                    <div className="truncate text-sm font-medium">{convite.email}</div>
                    <div className="text-xs text-suave">vale até {formatarDataCurta(dataCivilSP(convite.expiraEm))}</div>
                  </div>
                  <span className="rounded-full bg-avencer-suave px-2 py-0.5 text-[10px] font-semibold text-avencer">convite pendente</span>
                  {ehOwner && (
                    <form action={cancelarConviteAcao.bind(null, convite.id)}>
                      <button type="submit" className="text-xs text-suave underline-offset-2 hover:text-vencido hover:underline">
                        Cancelar
                      </button>
                    </form>
                  )}
                </li>
              )}
            </ul>

            {podeConvidar && (
              <div className="border-t border-divisor pt-3">
                {convite && <p className="mb-2 text-xs text-suave">Perdeu o link? Gere um novo — o anterior deixa de valer.</p>}
                <ConvidarParceiro rotuloBotao={convite ? "Novo link" : "Gerar convite"} />
              </div>
            )}
          </div>
        </section>

        {/* Tema */}
        <section aria-labelledby="sec-tema">
          <h2 id="sec-tema" className={SECAO}>
            Tema do casal
          </h2>
          <div className={CARD}>
            <SeletorTema atual={ehTema(casamento.tema) ? casamento.tema : "ROSE"} />
          </div>
        </section>

        {/* Aparência — preferência pessoal deste dispositivo (não é do casal, não vai ao banco) */}
        <section aria-labelledby="sec-aparencia">
          <h2 id="sec-aparencia" className={SECAO}>
            Aparência
          </h2>
          <div className={`${CARD} flex flex-col gap-2.5`}>
            <SeletorAparencia />
            <p className="text-xs text-suave">
              Vale só neste dispositivo. &quot;Sistema&quot; segue o modo claro/escuro do seu computador ou celular.
            </p>
          </div>
        </section>

        {/* Conta */}
        <section aria-labelledby="sec-conta">
          <h2 id="sec-conta" className={SECAO}>
            Conta
          </h2>
          <form action={sair}>
            <button type="submit" className={`${CARD} w-full text-left text-sm font-medium text-vencido hover:bg-vencido-suave`}>
              Sair da conta
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
