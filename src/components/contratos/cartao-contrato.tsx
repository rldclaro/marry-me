// Cartão de contrato na lista — docs/mockups/contratos.html
import Link from "next/link";
import { INFO_CATEGORIA, type CategoriaContrato } from "@/lib/contratos/categorias";
import type { ResumoContrato } from "@/lib/contratos/resumo";
import { formatarBRL } from "@/lib/dinheiro";
import { formatarDiaMes } from "@/lib/datas";
import { BarraProgresso } from "./barra-progresso";

export function CartaoContrato(props: {
  id: string;
  fornecedor: string;
  categoria: CategoriaContrato;
  resumo: ResumoContrato;
}) {
  const { rotulo, cor } = INFO_CATEGORIA[props.categoria];
  const { resumo } = props;
  const rodapeDireita = resumo.proxima
    ? `Próx: ${formatarBRL(resumo.proxima.valor)} · ${formatarDiaMes(resumo.proxima.vencimento)}`
    : "Quitado";

  return (
    <Link
      href={`/contratos/${props.id}`}
      className="block rounded-2xl border border-borda bg-superficie p-4 transition-colors hover:border-accent/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden="true" className="size-2 flex-none rounded-full" style={{ background: cor }} />
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold">{props.fornecedor}</div>
            <div className="text-xs text-suave">{rotulo}</div>
          </div>
        </div>
        <div className="text-[15px] font-bold whitespace-nowrap tabular-nums">{formatarBRL(resumo.total)}</div>
      </div>
      <div className="mt-3 mb-2">
        <BarraProgresso percentual={resumo.percentualPago} rotulo={`${props.fornecedor}: ${resumo.percentualPago}% pago`} />
      </div>
      <div className="flex justify-between gap-2 text-xs text-suave tabular-nums">
        <span>Pago {formatarBRL(resumo.pago)}</span>
        <span className={resumo.proxima ? undefined : "font-medium text-pago"}>{rodapeDireita}</span>
      </div>
    </Link>
  );
}
