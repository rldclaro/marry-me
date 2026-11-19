// Gera src/app/tokens.css a partir de src/lib/tokens.ts.  Uso: npm run tokens
import { writeFileSync } from "node:fs";
import { gerarCssTokens } from "../src/lib/tokens.ts";

const destino = new URL("../src/app/tokens.css", import.meta.url);
writeFileSync(destino, gerarCssTokens(), "utf8");
console.log(`Tokens gerados em ${destino.pathname}`);
