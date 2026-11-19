// Para onde mandar o usuário depois do login/cadastro (ex.: de volta ao link do convite).
// Só aceita caminhos INTERNOS — impede "open redirect" (?de=https://site-malicioso.com).
export function destinoSeguro(de: unknown, padrao = "/"): string {
  if (typeof de !== "string") return padrao;
  if (!de.startsWith("/") || de.startsWith("//") || de.includes("\\") || /[\r\n]/.test(de)) return padrao;
  if (/^\/[a-z]+:/i.test(de)) return padrao;
  return de;
}
