// Escritas escopadas de Contratos e Parcelas.
// Regra de ouro: todo `where` (ou `data` de criação) carrega o casamentoId do CasamentoAtual.
// Um id de outro casamento se comporta como "não encontrado" — nada é alterado.
import type { DbClient } from "../db.ts";
import type { CasamentoAtual } from "../tenant.ts";
import type { DadosContrato } from "../../lib/contratos/formulario.ts";
import { gerarParcelas, termosDoContrato, termosMudaram, type ParcelaGerada } from "../../lib/contratos/parcelas.ts";
import { civilParaDate } from "../../lib/datas.ts";

function parcelasParaCriar(parcelas: ParcelaGerada[]) {
  return parcelas.map((p) => ({ numero: p.numero, valor: p.valor.toFixed(2), vencimento: civilParaDate(p.vencimento) }));
}

function camposFinanceiros(dados: DadosContrato) {
  return {
    valorTotal: dados.termos.valorTotal.toFixed(2),
    entrada: dados.termos.entrada.toFixed(2),
    diaVencimento: dados.termos.diaVencimento,
  };
}

/** Cria o contrato JÁ com as parcelas geradas (uma única operação atômica). */
export async function criarContrato(db: DbClient, ctx: CasamentoAtual, dados: DadosContrato) {
  const parcelas = gerarParcelas(dados.termos);
  return db.contrato.create({
    data: {
      casamentoId: ctx.casamentoId,
      fornecedor: dados.fornecedor,
      categoria: dados.categoria,
      ...camposFinanceiros(dados),
      parcelas: { create: parcelasParaCriar(parcelas) },
    },
    select: { id: true },
  });
}

export type ResultadoAtualizacao =
  | { ok: true; parcelasRegeradas: boolean }
  | { ok: false; motivo: "NAO_ENCONTRADO" | "TERMOS_COM_PAGAMENTO" };

/**
 * Atualiza o contrato. Fornecedor/categoria sempre podem mudar.
 * Se os termos financeiros mudarem, as parcelas são REGERADAS — o que só é permitido
 * quando nenhuma parcela foi paga (para nunca perder um registro de pagamento).
 * Chame dentro de uma transação (lê e depois escreve).
 */
export async function atualizarContrato(
  db: DbClient,
  ctx: CasamentoAtual,
  contratoId: string,
  dados: DadosContrato,
): Promise<ResultadoAtualizacao> {
  const atual = await db.contrato.findFirst({
    where: { id: contratoId, casamentoId: ctx.casamentoId },
    include: { parcelas: { select: { numero: true, vencimento: true, pago: true } } },
  });
  if (!atual) return { ok: false, motivo: "NAO_ENCONTRADO" };

  const regerar = termosMudaram(termosDoContrato(atual), dados.termos);
  if (regerar && atual.parcelas.some((p) => p.pago)) return { ok: false, motivo: "TERMOS_COM_PAGAMENTO" };

  const novas = regerar ? gerarParcelas(dados.termos) : [];
  await db.contrato.update({
    where: { id: contratoId, casamentoId: ctx.casamentoId },
    data: {
      fornecedor: dados.fornecedor,
      categoria: dados.categoria,
      ...(regerar
        ? { ...camposFinanceiros(dados), parcelas: { deleteMany: {}, create: parcelasParaCriar(novas) } }
        : {}),
    },
  });
  return { ok: true, parcelasRegeradas: regerar };
}

/** Remove o contrato (e suas parcelas, em cascata). true = removido; false = não encontrado. */
export async function removerContrato(db: DbClient, ctx: CasamentoAtual, contratoId: string): Promise<boolean> {
  const r = await db.contrato.deleteMany({ where: { id: contratoId, casamentoId: ctx.casamentoId } });
  return r.count === 1;
}

/** Marca/desmarca uma parcela como paga. `quando` = data/hora do pagamento (padrão: agora). */
export async function marcarParcela(
  db: DbClient,
  ctx: CasamentoAtual,
  parcelaId: string,
  pago: boolean,
  quando: Date = new Date(),
): Promise<boolean> {
  const r = await db.parcela.updateMany({
    where: { id: parcelaId, contrato: { casamentoId: ctx.casamentoId } },
    data: { pago, dataPagamento: pago ? quando : null },
  });
  return r.count === 1;
}
