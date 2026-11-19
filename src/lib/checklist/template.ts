// Template padrão do checklist: 33 tarefas, da fase de 12 meses até a semana do casamento.
// Semeado quando o casamento é criado (onboarding) e por `npm run checklist:popular` nos já existentes.
// Os títulos de 12 e 10 meses vêm do mockup (docs/mockups/checklist.html).
import { FASES, type Fase } from "./fases.ts";

export const TEMPLATE_CHECKLIST: Record<Fase, readonly string[]> = {
  DOZE_MESES: [
    "Definir o orçamento total",
    "Primeira lista de convidados",
    "Visitar e fechar o local",
    "Contratar cerimonialista",
    "Definir o celebrante",
  ],
  DEZ_MESES: ["Buffet", "Fotografia e vídeo", "Enviar o save the date", "Decoração e flores", "Música: banda ou DJ"],
  OITO_MESES: [
    "Escolher o vestido",
    "Escolher o traje do noivo",
    "Convidar padrinhos e madrinhas",
    "Reservar hospedagem para convidados de fora",
    "Pesquisar destinos de lua de mel",
  ],
  SEIS_MESES: ["Encomendar os convites", "Bolo e doces", "Alianças", "Lista de presentes"],
  QUATRO_MESES: [
    "Dar entrada nos documentos do civil",
    "Definir o cardápio com o buffet",
    "Contratar maquiagem e cabelo",
    "Fechar a lua de mel",
  ],
  DOIS_MESES: ["Enviar os convites", "Provas do vestido e do traje", "Lembrancinhas", "Roteiro da cerimônia"],
  UM_MES: ["Confirmar presença dos convidados", "Mapa de mesas", "Reunião final com os fornecedores"],
  NA_SEMANA: ["Confirmar horários com os fornecedores", "Separar os pagamentos finais", "Descansar e aproveitar!"],
};

export type TarefaDoTemplate = { fase: Fase; titulo: string; ordem: number };

/** Lista "achatada", na ordem das fases; `ordem` recomeça em 0 em cada fase. */
export function tarefasDoTemplate(): TarefaDoTemplate[] {
  return FASES.flatMap((fase) => TEMPLATE_CHECKLIST[fase].map((titulo, ordem) => ({ fase, titulo, ordem })));
}
