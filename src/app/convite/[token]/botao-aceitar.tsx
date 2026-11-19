"use client";

import { useActionState } from "react";
import { aceitar, type EstadoAceite } from "./actions";

export function BotaoAceitar({ token }: { token: string }) {
  const [estado, acao, pendente] = useActionState<EstadoAceite, FormData>(() => aceitar(token), undefined);
  return (
    <form action={acao} className="flex flex-col gap-3">
      {estado?.erro && (
        <p role="alert" className="rounded-[10px] bg-vencido-suave px-3 py-2 text-sm text-vencido">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={pendente} className="rounded-xl bg-accent p-[15px] text-[15px] font-semibold text-sobre-accent hover:bg-accent-forte disabled:opacity-60">
        {pendente ? "Entrando…" : "Aceitar convite"}
      </button>
    </form>
  );
}
