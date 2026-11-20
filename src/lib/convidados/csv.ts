// Importação de convidados por CSV, sem biblioteca: leitor próprio (RFC 4180) + validação por linha.
//
// Aceita o que as planilhas costumam gerar:
// - separador vírgula, ponto e vírgula (Excel em português) ou tab, detectado pelo cabeçalho;
// - campos entre aspas, com vírgula, quebra de linha ou aspas duplicadas ("") dentro;
// - fim de linha \n, \r\n ou \r; BOM do UTF-8 no início.
// Colunas (cabeçalho obrigatório, em qualquer ordem, sem diferenciar maiúsculas/acentos):
//   nome*, grupo*, quantidade (vazio → 1), status (vazio → PENDENTE).
import { interpretarConvidadoForm, type DadosConvidado } from "./formulario.ts";
import { interpretarStatus, normalizarTexto } from "./status.ts";

export const MAX_LINHAS_CSV = 2000;
export const MAX_BYTES_CSV = 512 * 1024;

/** Detecta o separador contando, FORA de aspas, os candidatos na 1ª linha. */
export function detectarSeparador(texto: string): string {
  const contagem: Record<string, number> = { ",": 0, ";": 0, "\t": 0 };
  let aspas = false;
  for (const ch of texto) {
    if (ch === '"') aspas = !aspas;
    else if (!aspas && (ch === "\n" || ch === "\r")) break;
    else if (!aspas && ch in contagem) contagem[ch]++;
  }
  const [melhor, n] = Object.entries(contagem).sort((a, b) => b[1] - a[1])[0];
  return n > 0 ? melhor : ",";
}

/** Lê o CSV em linhas de células. Devolve também o nº da linha (no arquivo) onde cada registro começa. */
export function lerCsv(entrada: string, separador = detectarSeparador(entrada)): { celulas: string[]; linha: number }[] {
  const texto = entrada.charCodeAt(0) === 0xfeff ? entrada.slice(1) : entrada;
  const registros: { celulas: string[]; linha: number }[] = [];
  let celulas: string[] = [];
  let campo = "";
  let aspas = false;
  let linhaAtual = 1;
  let inicio = 1;

  const fecharCampo = () => {
    celulas.push(campo);
    campo = "";
  };
  const fecharRegistro = () => {
    fecharCampo();
    registros.push({ celulas, linha: inicio });
    celulas = [];
  };

  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (aspas) {
      if (ch === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else aspas = false;
      } else {
        if (ch === "\n" || (ch === "\r" && texto[i + 1] !== "\n")) linhaAtual++;
        campo += ch;
      }
    } else if (ch === '"' && campo === "") {
      aspas = true;
    } else if (ch === separador) {
      fecharCampo();
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && texto[i + 1] === "\n") i++;
      fecharRegistro();
      linhaAtual++;
      inicio = linhaAtual;
    } else {
      campo += ch;
    }
  }
  if (campo !== "" || celulas.length > 0) fecharRegistro();
  return registros;
}

const COLUNAS: Record<string, "nome" | "grupo" | "quantidade" | "status"> = {
  nome: "nome",
  convidado: "nome",
  grupo: "grupo",
  quantidade: "quantidade",
  qtd: "quantidade",
  pessoas: "quantidade",
  status: "status",
  rsvp: "status",
};

export type LinhaIgnorada = { linha: number; motivo: string };

/** Convidado válido lido do arquivo, com a linha de origem (para o resumo de duplicados). */
export type EntradaCsv = { linha: number; dados: DadosConvidado };

export type ResultadoCsv =
  | { ok: true; convidados: EntradaCsv[]; ignoradas: LinhaIgnorada[]; vazias: number }
  | { ok: false; erro: string };

/** Interpreta o arquivo inteiro: quais linhas viram convidados e por que as outras foram ignoradas. */
export function interpretarCsvConvidados(texto: string): ResultadoCsv {
  const registros = lerCsv(texto);
  const ehVazio = (c: string[]) => c.every((x) => x.trim() === "");
  const primeiro = registros.findIndex((r) => !ehVazio(r.celulas));
  if (primeiro === -1) return { ok: false, erro: "O arquivo está vazio." };

  // Cabeçalho → posição de cada coluna conhecida.
  const pos: Partial<Record<"nome" | "grupo" | "quantidade" | "status", number>> = {};
  registros[primeiro].celulas.forEach((c, i) => {
    const col = COLUNAS[normalizarTexto(c)];
    if (col && pos[col] === undefined) pos[col] = i;
  });
  if (pos.nome === undefined || pos.grupo === undefined) {
    return { ok: false, erro: "A primeira linha precisa ser o cabeçalho, com as colunas nome e grupo (quantidade e status são opcionais)." };
  }

  const dados = registros.slice(primeiro + 1);
  const naoVazias = dados.filter((r) => !ehVazio(r.celulas));
  if (naoVazias.length > MAX_LINHAS_CSV) return { ok: false, erro: `Máximo de ${MAX_LINHAS_CSV} convidados por arquivo.` };

  const convidados: EntradaCsv[] = [];
  const ignoradas: LinhaIgnorada[] = [];
  const celula = (r: string[], i: number | undefined) => (i === undefined ? "" : (r[i] ?? ""));

  for (const r of naoVazias) {
    const statusTxt = celula(r.celulas, pos.status);
    const status = interpretarStatus(statusTxt);
    if (status === null) {
      ignoradas.push({ linha: r.linha, motivo: `status "${statusTxt.trim()}" desconhecido (use pendente, confirmado ou recusado)` });
      continue;
    }
    const v = interpretarConvidadoForm({
      nome: celula(r.celulas, pos.nome),
      grupo: celula(r.celulas, pos.grupo),
      quantidade: celula(r.celulas, pos.quantidade),
      status,
      mesa: "",
      observacao: "",
      presente: false,
    });
    if (v.ok) convidados.push({ linha: r.linha, dados: v.dados });
    else {
      const [campo, msg] = Object.entries(v.erros)[0] ?? ["", "linha inválida"];
      ignoradas.push({ linha: r.linha, motivo: `${campo}: ${msg}` });
    }
  }
  return { ok: true, convidados, ignoradas, vazias: dados.length - naoVazias.length };
}
