import type { Metadata } from "next";
import { FormCadastro } from "./form-cadastro";

export const metadata: Metadata = { title: "Criar conta · Marry Me" };

export default function CadastroPage() {
  return <FormCadastro />;
}
