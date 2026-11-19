import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Fraunces, Great_Vibes, Inter } from "next/font/google";
import { SCRIPT_SPLASH_PULAR } from "@/lib/splash";
import { SCRIPT_APARENCIA } from "@/lib/aparencia";
import { LimparMarcaSplash } from "@/components/splash/sinais";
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

// A splash NÃO fica aqui: ela vive no layout do painel (login → splash → Visão Geral) e no
// primeiro acesso. Aqui só fica o script que, em F5/voltar, evita que ela "pisque".
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: os scripts abaixo marcam o <html> (data-modo, splash) antes do React assumir.
    <html
      lang="pt-BR"
      className={`${inter.variable} ${cormorant.variable} ${fraunces.variable} ${greatVibes.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Aparência (claro/escuro/sistema) salva NESTE dispositivo — aplicada antes da 1ª pintura. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_APARENCIA }} />
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_SPLASH_PULAR }} />
      </head>
      <body className="font-sans antialiased">
        <LimparMarcaSplash />
        {children}
      </body>
    </html>
  );
}
