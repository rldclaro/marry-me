"use client";

import { useActionState } from "react";
import Link from "next/link";
import { cadastrar } from "../actions";
import { Campo } from "../campo";

export function FormCadastro({ destino }: { destino: string }) {
  const [estado, acao, pendente] = useActionState(cadastrar, undefined);
  const e = estado?.erros ?? {};
  return (
    <form action={acao} className="flex flex-col gap-4">
      <input type="hidden" name="de" value={destino} />
      <Campo nome="nome" rotulo="Nome" autoComplete="name" valorInicial={estado?.valores?.nome} erro={e.nome} />
      <Campo nome="email" rotulo="E-mail" tipo="email" autoComplete="email" valorInicial={estado?.valores?.email} erro={e.email} />
      <Campo nome="senha" rotulo="Senha (mín. 8 caracteres)" tipo="password" autoComplete="new-password" erro={e.senha} />
      <Campo nome="confirmarSenha" rotulo="Confirme a senha" tipo="password" autoComplete="new-password" erro={e.confirmarSenha} />
      {estado?.erro && (
        <p role="alert" className="text-sm text-vencido">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={pendente} className="rounded-md bg-accent hover:bg-accent-forte font-medium px-4 py-2 text-sobre-accent disabled:opacity-60">
        {pendente ? "Criando conta…" : "Criar conta"}
      </button>
      <p className="text-center text-sm">
        Já tem conta? <Link href={destino === "/" ? "/login" : `/login?de=${encodeURIComponent(destino)}`} className="underline">Entrar</Link>
      </p>
    </form>
  );
}
