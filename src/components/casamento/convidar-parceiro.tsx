"use client";
// Convidar o parceiro: informa o e-mail → gera o link (válido por 7 dias) para copiar e enviar.
// O link só aparece logo após gerar: no banco fica apenas o hash do token.
import { useActionState, useState } from "react";
import { gerarConvite, type EstadoConvite } from "@/app/(app)/configuracoes/actions";

function LinkConvite({ token, email, expiraEm }: { token: string; email: string; expiraEm: string }) {
  const [copiado, setCopiado] = useState(false);
  const link = typeof window === "undefined" ? `/convite/${token}` : `${window.location.origin}/convite/${token}`;
  const validade = new Date(expiraEm).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-pago-suave p-3 text-sm">
      <p className="font-semibold text-pago">Convite criado para {email}</p>
      <p className="text-texto-2">Envie este link (WhatsApp, e-mail…). Vale até {validade} e só funciona para esse e-mail.</p>
      <div className="flex gap-2">
        <input readOnly value={link} aria-label="Link do convite" onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-lg border border-borda bg-superficie px-2.5 py-2 text-xs" />
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopiado(true);
            } catch {
              setCopiado(false);
            }
          }}
          className="flex-none rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-sobre-accent hover:bg-accent-forte"
        >
          {copiado ? "Copiado ✓" : "Copiar"}
        </button>
      </div>
    </div>
  );
}

export function ConvidarParceiro({ rotuloBotao = "Gerar convite" }: { rotuloBotao?: string }) {
  const [estado, acao, pendente] = useActionState<EstadoConvite, FormData>(gerarConvite, undefined);

  if (estado?.convite) return <LinkConvite {...estado.convite} />;

  return (
    <form action={acao} noValidate className="flex flex-col gap-2">
      <label htmlFor="email-convite" className="text-xs font-semibold tracking-[0.04em] text-suave">
        E-mail do parceiro(a)
      </label>
      <div className="flex gap-2">
        <input
          id="email-convite"
          name="email"
          type="email"
          autoComplete="off"
          defaultValue={estado?.email}
          placeholder="nome@exemplo.com"
          aria-invalid={estado?.erro ? true : undefined}
          aria-describedby={estado?.erro ? "erro-convite" : undefined}
          className="min-w-0 flex-1 rounded-xl border border-borda bg-superficie px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
        <button type="submit" disabled={pendente} className="flex-none rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-sobre-accent hover:bg-accent-forte disabled:opacity-60">
          {pendente ? "Gerando…" : rotuloBotao}
        </button>
      </div>
      {estado?.erro && (
        <p id="erro-convite" role="alert" className="text-xs text-vencido">
          {estado.erro}
        </p>
      )}
    </form>
  );
}
