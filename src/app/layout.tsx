import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Fraunces, Great_Vibes, Inter } from "next/font/google";
import "./globals.css";

// next/font já vem no Next (sem dependência nova): baixa as fontes no build e serve localmente.
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-cormorant" });
// Títulos de painel (mockups visao-geral-*.html).
const fraunces = Fraunces({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-fraunces" });
// Caligrafia (mockups onboarding/splash).
const greatVibes = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-great-vibes" });

export const metadata: Metadata = {
  title: "Marry Me",
  description: "Pagamentos e planejamento do casamento",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${cormorant.variable} ${fraunces.variable} ${greatVibes.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
