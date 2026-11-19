// Cálculos da Visão Geral — 100% derivados dos contratos/parcelas (nada é persistido).
// Puro e testável: recebe os dados já carregados (escopados) e o "hoje" em São Paulo.
//
// Definições:
// - custo total (custo real)  = Σ valorTotal dos contratos
// - já pago                   = Σ entradas + Σ parcelas pagas   (entrada é quitada na assinatura)
// - falta pagar               = custo total − já pago
// - próximo vencimento        = parcela NÃO paga com a menor data (inclui vencidas)
// - orçamento vs real         = orcamentoPlanejado (meta) × custo real; estourado quando real > meta
import Decimal from "decimal.js";
import { dateParaCivil, diasEntre, type DataCivil } from "./datas.ts";
import { CATEGORIAS, type CategoriaContrato } from "./contratos/categorias.ts";

export interface ContratoVG {
  id: string;
  fornecedor: string;
  categoria: string;
  valorTotal: Decimal.Value;
  entrada: Decimal.Value;
  parcelas: { id: string; numero: number; valor: Decimal.Value; vencimento: Date | DataCivil; pago: boolean }[];
}

export interface ParcelaPendente {
  parcelaId: string;
  contratoId: string;
  fornecedor: string;
  categoria: CategoriaContrato;
  numero: number;
  totalParcelas: number;
  valor: Decimal;
  vencimento: DataCivil;
}

export interface OrcamentoVsReal {
  planejado: Decimal;
  real: Decimal;
  /** planejado − real: positivo = ainda cabe; negativo = estourou. */
  diferenca: Decimal;
  estourado: boolean;
  /** real ÷ planejado em %, arredondado para baixo (pode passar de 100). */
  percentualUsado: number;
}

export interface GastoCategoria {
  categoria: CategoriaContrato;
  total: Decimal;
  /** Largura da barra: % em relação à MAIOR categoria (a maior = 100), como no mockup. */
  percentualDoMaior: number;
  quantidade: number;
}

export interface VisaoGeral {
  custoTotal: Decimal;
  pago: Decimal;
  falta: Decimal;
  percentualPago: number;
  fornecedores: number;
  proximo: ParcelaPendente | null;
  /** Pendentes em ordem de vencimento (vencidas primeiro). */
  pendentes: ParcelaPendente[];
  proximos30Dias: { quantidade: number; total: Decimal };
  vencidas: { quantidade: number; total: Decimal };
  /** null quando o casal ainda não definiu o orçamento planejado. */
  orcamento: OrcamentoVsReal | null;
  categorias: GastoCategoria[];
}

export const JANELA_PROXIMOS_DIAS = 30;

const dec = (v: Decimal.Value) => new Decimal(v.toString());
const pct = (parte: Decimal, todo: Decimal) => (todo.isZero() ? 0 : parte.dividedBy(todo).times(100).floor().toNumber());
const somar = (xs: { valor: Decimal }[]) => xs.reduce((acc, x) => acc.plus(x.valor), new Decimal(0));

function categoriaValida(c: string): CategoriaContrato {
  return (CATEGORIAS as readonly string[]).includes(c) ? (c as CategoriaContrato) : "OUTROS";
}

export function calcularVisaoGeral(
  contratos: ContratoVG[],
  orcamentoPlanejado: Decimal.Value | null | undefined,
  hoje: DataCivil,
): VisaoGeral {
  let custoTotal = new Decimal(0);
  let pago = new Decimal(0);
  const pendentes: ParcelaPendente[] = [];
  const porCategoria = new Map<CategoriaContrato, { total: Decimal; quantidade: number }>();

  for (const c of contratos) {
    const valorTotal = dec(c.valorTotal);
    const categoria = categoriaValida(c.categoria);
    custoTotal = custoTotal.plus(valorTotal);
    pago = pago.plus(dec(c.entrada));

    const atual = porCategoria.get(categoria) ?? { total: new Decimal(0), quantidade: 0 };
    porCategoria.set(categoria, { total: atual.total.plus(valorTotal), quantidade: atual.quantidade + 1 });

    for (const p of c.parcelas) {
      if (p.pago) {
        pago = pago.plus(dec(p.valor));
        continue;
      }
      pendentes.push({
        parcelaId: p.id,
        contratoId: c.id,
        fornecedor: c.fornecedor,
        categoria,
        numero: p.numero,
        totalParcelas: c.parcelas.length,
        valor: dec(p.valor),
        vencimento: typeof p.vencimento === "string" ? p.vencimento : dateParaCivil(p.vencimento),
      });
    }
  }

  // Ordem: data; empate → fornecedor; depois nº da parcela (determinístico).
  pendentes.sort(
    (a, b) =>
      a.vencimento.localeCompare(b.vencimento) || a.fornecedor.localeCompare(b.fornecedor, "pt-BR") || a.numero - b.numero,
  );

  const vencidas = pendentes.filter((p) => p.vencimento < hoje);
  const proximos30 = pendentes.filter((p) => {
    const d = diasEntre(hoje, p.vencimento);
    return d >= 0 && d <= JANELA_PROXIMOS_DIAS;
  });

  const falta = custoTotal.minus(pago);

  let orcamento: OrcamentoVsReal | null = null;
  if (orcamentoPlanejado !== null && orcamentoPlanejado !== undefined) {
    const planejado = dec(orcamentoPlanejado);
    if (planejado.gt(0)) {
      orcamento = {
        planejado,
        real: custoTotal,
        diferenca: planejado.minus(custoTotal),
        estourado: custoTotal.gt(planejado),
        percentualUsado: pct(custoTotal, planejado),
      };
    }
  }

  const ordenadas = [...porCategoria.entries()]
    .map(([categoria, v]) => ({ categoria, ...v }))
    .sort((a, b) => b.total.comparedTo(a.total) || CATEGORIAS.indexOf(a.categoria) - CATEGORIAS.indexOf(b.categoria));
  const maior = ordenadas[0]?.total ?? new Decimal(0);
  const categorias = ordenadas.map((c) => ({ ...c, percentualDoMaior: pct(c.total, maior) }));

  return {
    custoTotal,
    pago,
    falta,
    percentualPago: Math.min(pct(pago, custoTotal), 100),
    fornecedores: contratos.length,
    proximo: pendentes[0] ?? null,
    pendentes,
    proximos30Dias: { quantidade: proximos30.length, total: somar(proximos30) },
    vencidas: { quantidade: vencidas.length, total: somar(vencidas) },
    orcamento,
    categorias,
  };
}
