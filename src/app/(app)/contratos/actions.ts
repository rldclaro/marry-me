"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/server/db";
import { exigirCasamentoAtual } from "@/server/tenant";
import { interpretarContratoForm, type CampoForm } from "@/lib/contratos/formulario";
import { atualizarContrato, criarContrato, marcarParcela, removerContrato } from "@/server/dados/contratos-escrita";
import { sincronizarStatusNecessidades } from "@/server/dados/necessidades";

export type ResultadoSalvar = { erros: Partial<Record<CampoForm | "_form", string>> } | undefined;

async function contexto() {
  return exigirCasamentoAtual(await auth());
}

function revalidarTudo() {
  // Contratos aparecem em várias telas (lista, detalhe, vencimentos, visão geral).
  revalidatePath("/", "layout");
}

/** Cria (id = null) ou atualiza um contrato. Em caso de sucesso, redireciona para o detalhe. */
export async function salvarContrato(id: string | null, valores: unknown): Promise<ResultadoSalvar> {
  const ctx = await contexto();
  const r = interpretarContratoForm(valores);
  if (!r.ok) return { erros: r.erros };

  let destino: string;
  if (id === null) {
    destino = (await criarContrato(prisma, ctx, r.dados)).id;
  } else {
    if (typeof id !== "string") return { erros: { _form: "Contrato inválido." } };
    const res = await prisma.$transaction((tx) => atualizarContrato(tx, ctx, id, r.dados));
    if (!res.ok) {
      return {
        erros: {
          _form:
            res.motivo === "NAO_ENCONTRADO"
              ? "Contrato não encontrado."
              : "Há parcelas pagas: para mudar valores, nº de parcelas ou datas, desmarque os pagamentos antes.",
        },
      };
    }
    destino = id;
  }

  revalidarTudo();
  redirect(`/contratos/${destino}`);
}

export async function excluirContrato(id: string): Promise<void> {
  const ctx = await contexto();
  // Os inclusos do contrato vão junto (cascata) → as necessidades que eles cobriam podem voltar a ABERTO.
  if (typeof id === "string") {
    await prisma.$transaction(async (tx) => {
      if (await removerContrato(tx, ctx, id)) await sincronizarStatusNecessidades(tx, ctx);
    });
  }
  revalidarTudo();
  redirect("/contratos");
}

export async function alternarPagamento(parcelaId: string, pago: boolean): Promise<void> {
  const ctx = await contexto();
  if (typeof parcelaId !== "string" || typeof pago !== "boolean") return;
  await marcarParcela(prisma, ctx, parcelaId, pago);
  revalidarTudo();
}
