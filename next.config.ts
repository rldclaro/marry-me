import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O indicador flutuante do modo dev cobria a aba "Início" no mobile.
  // Desligado: erros de build/runtime continuam aparecendo no overlay do Next.
  devIndicators: false,
};

export default nextConfig;
