import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { destinoSeguro } from "@/lib/redirecionamento";
import { FormLogin } from "./form-login";

export const metadata: Metadata = { title: "Entrar · Marry Me" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ de?: string }> }) {
  const destino = destinoSeguro((await searchParams).de);
  if ((await auth())?.user?.id) redirect(destino);
  return <FormLogin destino={destino} />;
}
