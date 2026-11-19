// Layout de login/cadastro. O redirecionamento de quem já está logado fica em cada página,
// porque só a página enxerga o ?de= (para voltar ao link do convite).
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-6 px-4">
      <h1 className="text-center font-serif text-3xl font-semibold tracking-[0.14em] uppercase">Marry Me</h1>
      {children}
    </main>
  );
}
