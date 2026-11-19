// 4 KPIs — custo total, já pago, falta pagar, próximo vencimento (mockups visao-geral-*).
import type { VisaoGeral } from "@/lib/visao-geral";
import { prazoParcela } from "@/lib/contratos/resumo";
import { formatarBRL } from "@/lib/dinheiro";
import { formatarDiaMes, type DataCivil } from "@/lib/datas";
import { Cartao, ROTULO_KPI } from "./cartao";

const TOM_PRAZO = { vencido: "text-vencido", alerta: "text-avencer", neutro: "text-suave" } as const;

function Kpi(props: { rotulo: React.ReactNode; valor: string; detalhe?: React.ReactNode; classeValor?: string; classeDetalhe?: string }) {
  return (
    <Cartao as="div" className="p-4 md:px-6 md:py-[22px]">
      <div className={ROTULO_KPI}>{props.rotulo}</div>
      <div className={`mt-2 text-[22px] font-bold tracking-[-0.02em] tabular-nums md:mt-2.5 md:text-[30px] ${props.classeValor ?? ""}`}>
        {props.valor}
      </div>
      {props.detalhe && <div className={`mt-0.5 text-xs md:mt-1.5 md:text-[13px] ${props.classeDetalhe ?? "text-suave"}`}>{props.detalhe}</div>}
    </Cartao>
  );
}

export function Kpis({ visao, hoje }: { visao: VisaoGeral; hoje: DataCivil }) {
  const { proximo } = visao;
  const prazo = proximo ? prazoParcela(proximo.vencimento, hoje) : null;
  const primeiroNome = proximo?.fornecedor.split(/\s+/)[0];
  const restante = visao.custoTotal.isZero() ? 0 : 100 - visao.percentualPago;

  return (
    <section aria-label="Indicadores" className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(210px,1fr))] md:gap-4">
      <Kpi
        rotulo="Custo total"
        valor={formatarBRL(visao.custoTotal)}
        detalhe={<span className="hidden md:inline">{visao.fornecedores} {visao.fornecedores === 1 ? "fornecedor" : "fornecedores"}</span>}
      />
      <Kpi
        rotulo="Já pago"
        valor={formatarBRL(visao.pago)}
        classeValor="text-pago"
        detalhe={<span className="hidden md:inline">{visao.percentualPago}% do total</span>}
        classeDetalhe="font-semibold text-pago"
      />
      <Kpi
        rotulo="Falta pagar"
        valor={formatarBRL(visao.falta)}
        detalhe={<span className="hidden md:inline">{restante}% restante</span>}
      />
      <Kpi
        rotulo={
          <>
            <span className="md:hidden">Próximo</span>
            <span className="hidden md:inline">Próximo vencimento</span>
          </>
        }
        valor={proximo ? formatarBRL(proximo.valor) : "—"}
        classeDetalhe={`font-semibold ${prazo ? TOM_PRAZO[prazo.tom] : "text-suave"}`}
        detalhe={
          proximo && prazo ? (
            <>
              {primeiroNome} · {formatarDiaMes(proximo.vencimento)}
              <span className="hidden md:inline"> · {prazo.texto}</span>
            </>
          ) : (
            "Nada pendente"
          )
        }
      />
    </section>
  );
}
