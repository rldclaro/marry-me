// Onboarding + convites contra o Postgres REAL (Neon), sempre dentro de transação DESFEITA no final.
// Foco: um convite NUNCA dá acesso a outro casamento.
import { afterAll, describe, expect, it } from "vitest";
import Decimal from "decimal.js";
import { Prisma, PrismaClient } from "@prisma/client";
import { getCasamentoAtual, type CasamentoAtual } from "@/server/tenant";
import { criarCasamentoInicial } from "@/server/onboarding";
import { cancelarConvite, criarConvite, obterConvitePendente } from "@/server/dados/convites";
import { aceitarConvite, lerConvite } from "@/server/convites/aceite";
import { atualizarCasamento, definirTema, obterCasamento } from "@/server/dados/casamento";
import { criarContrato } from "@/server/dados/contratos-escrita";
import { listarContratos } from "@/server/dados/contratos";
import { gerarToken } from "@/server/convites/token";

const prisma = new PrismaClient();
afterAll(() => prisma.$disconnect());

type Tx = Prisma.TransactionClient;
class Rollback extends Error {}
async function emTransacaoDesfeita(fn: (tx: Tx) => Promise<void>) {
  await expect(
    prisma.$transaction(
      async (tx) => {
        await fn(tx);
        throw new Rollback();
      },
      { timeout: 40_000, maxWait: 10_000 },
    ),
  ).rejects.toBeInstanceOf(Rollback);
}

const sufixo = () => crypto.randomUUID().slice(0, 8);
async function novoUsuario(tx: Tx, rotulo: string) {
  const email = `${rotulo}-${sufixo()}@convites.local`;
  return tx.user.create({ data: { nome: rotulo, email, senhaHash: "x" }, select: { id: true, email: true } });
}
const dadosCasal = (n1: string, n2: string) => ({ nomeNoivo1: n1, nomeNoivo2: n2, dataCasamento: "2027-06-12", orcamentoPlanejado: new Decimal("90000") });

/** Usuário + casamento criado pelo onboarding (vira OWNER). */
async function casalComDono(tx: Tx, rotulo: string) {
  const dono = await novoUsuario(tx, `dono-${rotulo}`);
  const r = await criarCasamentoInicial(tx, dono.id, dadosCasal(`${rotulo}1`, `${rotulo}2`));
  if (!r.ok) throw new Error("onboarding falhou");
  const ctx = (await getCasamentoAtual({ user: { id: dono.id } }, tx))!;
  return { dono, ctx };
}

async function convidar(tx: Tx, ctx: CasamentoAtual, email: string, agora?: Date) {
  const r = await criarConvite(tx, ctx, email, agora);
  if (!r.ok) throw new Error(`convite falhou: ${r.motivo}`);
  return r;
}

const membrosDe = (tx: Tx, casamentoId: string) =>
  tx.membership.findMany({ where: { casamentoId }, select: { userId: true, papel: true }, orderBy: { papel: "asc" } });

describe("onboarding (Neon, rollback)", () => {
  it("cria o casamento com nomes/data/orçamento e torna o usuário OWNER; não cria um segundo", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const { dono, ctx } = await casalComDono(tx, "A");
      expect(ctx.papel).toBe("OWNER");
      const c = await obterCasamento(tx, ctx);
      expect([c?.nomeNoivo1, c?.dataCasamento?.toISOString().slice(0, 10), c?.orcamentoPlanejado?.toFixed(2), c?.tema]).toEqual([
        "A1", "2027-06-12", "90000.00", "ROSE",
      ]);

      expect(await criarCasamentoInicial(tx, dono.id, dadosCasal("X", "Y"))).toEqual({ ok: false, motivo: "JA_TEM_CASAMENTO" });
      expect(await tx.membership.count({ where: { userId: dono.id } })).toBe(1);
    });
  });
});

describe("convite do parceiro (Neon, rollback)", () => {
  it("fluxo feliz: o parceiro aceita e vira PARCEIRO do MESMO casamento, vendo os dados dele", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const { dono, ctx: A } = await casalComDono(tx, "A");
      await criarContrato(tx, A, {
        fornecedor: "Buffet do A",
        categoria: "ALIMENTACAO",
        termos: { valorTotal: new Decimal("1000"), entrada: new Decimal("0"), numeroParcelas: 1, primeiroVencimento: "2027-01-10", diaVencimento: null },
      });
      const parceiro = await novoUsuario(tx, "parceiro");
      const { token } = await convidar(tx, A, parceiro.email);

      expect((await lerConvite(tx, token)).situacao).toBe("VALIDO");
      expect(await aceitarConvite(tx, token, parceiro.id)).toEqual({ ok: true, casamentoId: A.casamentoId, jaEraMembro: false });

      expect(await membrosDe(tx, A.casamentoId)).toEqual([
        { userId: dono.id, papel: "OWNER" },
        { userId: parceiro.id, papel: "PARCEIRO" },
      ]);
      const ctxParceiro = (await getCasamentoAtual({ user: { id: parceiro.id } }, tx))!;
      expect([ctxParceiro.casamentoId, ctxParceiro.papel]).toEqual([A.casamentoId, "PARCEIRO"]);
      expect((await listarContratos(tx, ctxParceiro)).map((c) => c.fornecedor)).toEqual(["Buffet do A"]);

      // Uso único
      expect((await lerConvite(tx, token)).situacao).toBe("USADO");
      expect(await aceitarConvite(tx, token, parceiro.id)).toEqual({ ok: false, motivo: "USADO" });
      // Casal completo: não dá para convidar um terceiro
      expect(await criarConvite(tx, A, "terceiro@convites.local")).toEqual({ ok: false, motivo: "CASAL_COMPLETO" });
    });
  });

  it("NUNCA dá acesso a outro casamento: dono de B não entra em A, mesmo com o e-mail convidado", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const { ctx: A } = await casalComDono(tx, "A");
      const { dono: donoB, ctx: B } = await casalComDono(tx, "B");
      const { token } = await convidar(tx, A, donoB.email); // A convida justamente o e-mail do dono de B

      expect(await aceitarConvite(tx, token, donoB.id)).toEqual({ ok: false, motivo: "OUTRO_CASAMENTO" });
      expect((await membrosDe(tx, A.casamentoId)).map((m) => m.userId)).not.toContain(donoB.id);
      expect(await tx.membership.findMany({ where: { userId: donoB.id }, select: { casamentoId: true } })).toEqual([{ casamentoId: B.casamentoId }]);
      expect((await getCasamentoAtual({ user: { id: donoB.id } }, tx))?.casamentoId).toBe(B.casamentoId);
      expect((await lerConvite(tx, token)).situacao).toBe("VALIDO"); // convite não foi "gasto"
    });
  });

  it("NUNCA dá acesso a outro casamento: o convite de A só leva para A (nunca para B)", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const { ctx: A } = await casalComDono(tx, "A");
      const { ctx: B } = await casalComDono(tx, "B");
      const parceiro = await novoUsuario(tx, "parceiro");
      const { token } = await convidar(tx, A, parceiro.email);

      await aceitarConvite(tx, token, parceiro.id);
      expect(await tx.membership.count({ where: { userId: parceiro.id, casamentoId: B.casamentoId } })).toBe(0);
      expect(await membrosDe(tx, B.casamentoId)).toHaveLength(1);
      expect((await getCasamentoAtual({ user: { id: parceiro.id } }, tx))?.casamentoId).toBe(A.casamentoId);
    });
  });

  it("e-mail diferente do convidado não aceita (link vazado não serve)", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const { ctx: A } = await casalComDono(tx, "A");
      const intruso = await novoUsuario(tx, "intruso");
      const { token } = await convidar(tx, A, "convidado-de-verdade@convites.local");

      expect(await aceitarConvite(tx, token, intruso.id)).toEqual({ ok: false, motivo: "EMAIL_DIFERENTE" });
      expect(await tx.membership.count({ where: { userId: intruso.id } })).toBe(0);
    });
  });

  it("token inexistente, adulterado, expirado ou cancelado não vale", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const { ctx: A } = await casalComDono(tx, "A");
      const parceiro = await novoUsuario(tx, "parceiro");

      expect(await aceitarConvite(tx, gerarToken().token, parceiro.id)).toEqual({ ok: false, motivo: "INEXISTENTE" });
      expect(await aceitarConvite(tx, "lixo", parceiro.id)).toEqual({ ok: false, motivo: "INEXISTENTE" });

      const { token } = await convidar(tx, A, parceiro.email);
      const adulterado = token.slice(0, -1) + (token.endsWith("A") ? "B" : "A");
      expect(await aceitarConvite(tx, adulterado, parceiro.id)).toEqual({ ok: false, motivo: "INEXISTENTE" });

      // Expirado: criado há 8 dias (validade 7)
      const velho = await convidar(tx, A, parceiro.email, new Date(Date.now() - 8 * 86_400_000));
      expect(await aceitarConvite(tx, velho.token, parceiro.id)).toEqual({ ok: false, motivo: "EXPIRADO" });

      // Novo convite cancelou o anterior; cancelar o atual também invalida
      expect(await aceitarConvite(tx, token, parceiro.id)).toEqual({ ok: false, motivo: "CANCELADO" });
      const atual = await convidar(tx, A, parceiro.email);
      expect(await cancelarConvite(tx, A, atual.conviteId)).toBe(true);
      expect(await aceitarConvite(tx, atual.token, parceiro.id)).toEqual({ ok: false, motivo: "CANCELADO" });

      expect(await tx.membership.count({ where: { userId: parceiro.id } })).toBe(0);
    });
  });

  it("outro casamento não vê nem cancela o convite de A; PARCEIRO não convida", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const { ctx: A } = await casalComDono(tx, "A");
      const { ctx: B } = await casalComDono(tx, "B");
      const { conviteId } = await convidar(tx, A, "alguem@convites.local");

      expect(await obterConvitePendente(tx, B)).toBeNull();
      expect(await cancelarConvite(tx, B, conviteId)).toBe(false);
      expect((await obterConvitePendente(tx, A))?.id).toBe(conviteId);

      const parceiroCtx = { ...A, papel: "PARCEIRO" } as CasamentoAtual;
      expect(await criarConvite(tx, parceiroCtx, "x@convites.local")).toEqual({ ok: false, motivo: "SOMENTE_OWNER" });
      expect(await cancelarConvite(tx, parceiroCtx, conviteId)).toBe(false);
    });
  });

  it("no banco fica só o hash do token", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const { ctx: A } = await casalComDono(tx, "A");
      const { token, conviteId } = await convidar(tx, A, "alguem@convites.local");
      const linha = await tx.convite.findUniqueOrThrow({ where: { id: conviteId } });
      expect(JSON.stringify(linha)).not.toContain(token);
      expect(linha.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    });
  });
});

describe("configurações escopadas (Neon, rollback)", () => {
  it("editar casal e tema só afeta o MEU casamento", async () => {
    await emTransacaoDesfeita(async (tx) => {
      const { ctx: A } = await casalComDono(tx, "A");
      const { ctx: B } = await casalComDono(tx, "B");

      await atualizarCasamento(tx, B, { nomeNoivo1: "Novo", nomeNoivo2: "Nome", dataCasamento: null, orcamentoPlanejado: null });
      await definirTema(tx, B, "AZUL");

      const a = await obterCasamento(tx, A);
      const b = await obterCasamento(tx, B);
      expect([a?.nomeNoivo1, a?.tema, a?.orcamentoPlanejado?.toFixed(2)]).toEqual(["A1", "ROSE", "90000.00"]);
      expect([b?.nomeNoivo1, b?.tema, b?.dataCasamento, b?.orcamentoPlanejado]).toEqual(["Novo", "AZUL", null, null]);
    });
  });

  it("o rollback funcionou: nenhum dado de teste ficou no banco", async () => {
    expect(await prisma.user.count({ where: { email: { endsWith: "@convites.local" } } })).toBe(0);
    expect(await prisma.convite.count({ where: { email: { endsWith: "@convites.local" } } })).toBe(0);
  });
});
