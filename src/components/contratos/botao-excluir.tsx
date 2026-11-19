"use client";
// Excluir contrato, com confirmação (as parcelas vão junto).
import { useTransition } from "react";
import { excluirContrato } from "@/app/(app)/contratos/actions";

export function BotaoExcluirContrato({ id, fornecedor }: { id: string; fornecedor: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      onClick={() => {
        if (window.confirm(`Excluir o contrato "${fornecedor}" e todas as suas parcelas? Isso não pode ser desfeito.`)) {
          iniciar(() => excluirContrato(id));
        }
      }}
      className="rounded-[10px] border border-vencido/30 px-4 py-2.5 text-sm font-medium text-vencido hover:bg-vencido-suave disabled:opacity-50"
    >
      {pendente ? "Excluindo…" : "Excluir"}
    </button>
  );
}
