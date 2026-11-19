import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Fraunces, Great_Vibes, Inter } from "next/font/google";
import { obterEstadoSplash } from "@/server/splash";
import { SCRIPT_SPLASH_INICIO, SCRIPT_SPLASH_PULAR } from "@/lib/splash";
import { Splash } from "@/components/splash/splash";
import "./globals.css";

// next/font já vem no Next (sem dependência nova): baixa as fontes no build e serve localmente.
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter" });
// Marca e slogan (itálico) da splash.
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"], variable: "--font-cormorant" });
// Títulos de painel (mockups visao-geral-*.html).
const fraunces = Fraunces({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-fraunces" });
// Caligrafia (mockups onboarding/splash).
const greatVibes = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-great-vibes" });

export const metadata: Metadata = {
  title: "Marry Me",
  description: "Pagamentos e planejamento do casamento",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#3B1D2B" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const estadoSplash = await obterEstadoSplash();
  return (
    // suppressHydrationWarning: o script abaixo pode marcar o <html> antes do React assumir.
    <html
      lang="pt-BR"
      className={`${inter.variable} ${cormorant.variable} ${fraunces.variable} ${greatVibes.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_SPLASH_PULAR }} />
      </head>
      <body className="font-sans antialiased">
        <Splash estado={estadoSplash} />
        {/* Marca o instante em que a splash apareceu (base do tempo mínimo e do teto). */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_SPLASH_INICIO }} />
        {/* Suspense: a splash é enviada e pintada já; o resto da página chega em seguida (streaming). */}
        <Suspense fallback={null}>{children}</Suspense>
      </body>
    </html>
  );
}
