import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { destinoSeguro } from "@/lib/redirecionamento";
import { FormCadastro } from "./form-cadastro";

export const metadata: Metadata = { title: "Criar conta · Marry Me" };

export default async function CadastroPage({ searchParams }: { searchParams: Promise<{ de?: string }> }) {
  const destino = destinoSeguro((await searchParams).de);
  if ((await auth())?.user?.id) redirect(destino);
  return <FormCadastro destino={destino} />;
}
