"use client";

import { useActionState } from "react";
import Link from "next/link";
import { entrar } from "../actions";
import { Campo } from "../campo";

export function FormLogin({ destino }: { destino: string }) {
  const [estado, acao, pendente] = useActionState(entrar, undefined);
  return (
    <form action={acao} className="flex flex-col gap-4">
      <input type="hidden" name="de" value={destino} />
      <Campo nome="email" rotulo="E-mail" tipo="email" autoComplete="email" valorInicial={estado?.valores?.email} />
      <Campo nome="senha" rotulo="Senha" tipo="password" autoComplete="current-password" />
      {estado?.erro && (
        <p role="alert" className="text-sm text-vencido">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={pendente} className="rounded-md bg-accent hover:bg-accent-forte font-medium px-4 py-2 text-sobre-accent disabled:opacity-60">
        {pendente ? "Entrando…" : "Entrar"}
      </button>
      <p className="text-center text-sm">
        Ainda não tem conta? <Link href={destino === "/" ? "/cadastro" : `/cadastro?de=${encodeURIComponent(destino)}`} className="underline">Cadastre-se</Link>
      </p>
    </form>
  );
}
