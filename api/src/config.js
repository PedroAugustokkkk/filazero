import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Render e outras hospedagens definem PORT; localmente fica 3200.
export const PORTA = Number(process.env.PORT || process.env.PORTA) || 3200;

// Uma senha prioritária entra na fila como se tivesse chegado este tanto de minutos antes.
export const BONUS_PRIORIDADE_MIN = 15;

// Acima disso o relatório do gestor levanta alerta.
export const LIMITE_ESPERA_MIN = 20;

// Peso do atendimento mais recente na média móvel do tempo de atendimento.
export const ALFA = 0.3;

export const MAX_CHAMADAS = 3;

// Virada do atendimento: a partir desta hora começa o dia seguinte (senhas zeram, médias ficam).
// O fuso é fixo porque o servidor do Render roda em UTC. HORA_VIRADA=0 volta para a meia-noite.
export const FUSO = process.env.FUSO || 'America/Bahia';
export const HORA_VIRADA = Number(process.env.HORA_VIRADA ?? 22);

export const ARQUIVO_ESTADO = process.env.ARQUIVO_ESTADO || path.join(RAIZ, 'data', 'estado.json');

export const SERVICOS_PADRAO = [
  { id: 'caixa', nome: 'Caixa', letra: 'C', tempoMedioMin: 5 },
  { id: 'atendimento', nome: 'Atendimento', letra: 'A', tempoMedioMin: 8 },
  { id: 'informacoes', nome: 'Informações', letra: 'I', tempoMedioMin: 3 },
];

export const GUICHES_PADRAO = [
  { id: 'g1', nome: 'Guichê 1', servicos: ['caixa'] },
  { id: 'g2', nome: 'Guichê 2', servicos: ['caixa'] },
  { id: 'g3', nome: 'Guichê 3', servicos: ['atendimento', 'informacoes'] },
  { id: 'g4', nome: 'Guichê 4', servicos: ['caixa', 'atendimento', 'informacoes'] },
];

export const VERSAO = '1.0.0';
