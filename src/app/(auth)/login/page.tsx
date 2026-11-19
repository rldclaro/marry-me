import type { Metadata } from "next";
import { FormLogin } from "./form-login";

export const metadata: Metadata = { title: "Entrar · Marry Me" };

export default function LoginPage() {
  return <FormLogin />;
}
