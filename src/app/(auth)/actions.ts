"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/server/db";
import { cadastrarUsuario } from "@/server/auth/cadastrar";
import { destinoSeguro } from "@/lib/redirecionamento";

export type EstadoForm = {
  erro?: string;
  erros?: Record<string, string>;
  valores?: Record<string, string>;
} | undefined;

function texto(fd: FormData, campo: string): string {
  const v = fd.get(campo);
  return typeof v === "string" ? v : "";
}

async function entrarComCredenciais(email: string, senha: string, destino: string): Promise<EstadoForm> {
  try {
    // Em caso de sucesso, signIn lança um "redirect" do Next — por isso relançamos tudo que não for AuthError.
    await signIn("credentials", { email, senha, redirectTo: destino });
    return undefined;
  } catch (e) {
    if (e instanceof AuthError) return { erro: "E-mail ou senha inválidos.", valores: { email } };
    throw e;
  }
}

export async function entrar(_prev: EstadoForm, fd: FormData): Promise<EstadoForm> {
  return entrarComCredenciais(texto(fd, "email"), texto(fd, "senha"), destinoSeguro(texto(fd, "de")));
}

export async function cadastrar(_prev: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const entrada = {
    nome: texto(fd, "nome"),
    email: texto(fd, "email"),
    senha: texto(fd, "senha"),
    confirmarSenha: texto(fd, "confirmarSenha"),
  };
  const r = await cadastrarUsuario(prisma, entrada);
  if (!r.ok) return { erros: r.erros, valores: { nome: entrada.nome, email: entrada.email } };
  return entrarComCredenciais(r.usuario.email, entrada.senha, destinoSeguro(texto(fd, "de")));
}

export async function sair() {
  await signOut({ redirectTo: "/login" });
}
