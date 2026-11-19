"use client";
// Botão "Pagar" / "Desfazer" de uma parcela. Recebe a server action já com os argumentos (bind).
import { useFormStatus } from "react-dom";

function Interno({ pago, descricao }: { pago: boolean; descricao: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={pago ? `Desmarcar pagamento: ${descricao}` : `Marcar como paga: ${descricao}`}
      className={
        pago
          ? "rounded-full px-2.5 py-1 text-[11px] font-medium text-suave underline-offset-2 hover:underline disabled:opacity-50"
          : "rounded-full border border-accent/50 px-3 py-1 text-xs font-semibold text-accent-forte hover:bg-accent-suave disabled:opacity-50"
      }
    >
      {pending ? "…" : pago ? "Desfazer" : "Pagar"}
    </button>
  );
}

export function BotaoPagamento({ acao, pago, descricao }: { acao: () => Promise<void>; pago: boolean; descricao: string }) {
  return (
    <form action={acao} className="flex-none">
      <Interno pago={pago} descricao={descricao} />
    </form>
  );
}
