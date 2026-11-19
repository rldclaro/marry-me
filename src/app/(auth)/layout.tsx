import { redirect } from "next/navigation";
import { auth } from "@/auth";

// Quem já está logado não precisa ver login/cadastro.
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (session?.user?.id) redirect("/");
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-6 px-4">
      <h1 className="text-center text-3xl">Marry Me</h1>
      {children}
    </main>
  );
}
