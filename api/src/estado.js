import fs from 'node:fs';
import path from 'node:path';
import { GUICHES_PADRAO, SERVICOS_PADRAO } from './config.js';

export function diaDe(data) {
  const d = new Date(data);
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

export function criarEstadoInicial(dia, mediaAnterior = null) {
  return {
    dia,
    sequencias: {},
    servicos: SERVICOS_PADRAO.map((s) => ({ ...s })),
    senhas: [],
    guiches: GUICHES_PADRAO.map((g) => ({
      ...g,
      servicos: [...g.servicos],
      status: 'fechado',
      atendente: null,
      senhaAtualId: null,
    })),
    chamadas: [],
    mediaServico: Object.fromEntries(
      SERVICOS_PADRAO.map((s) => [s.id, mediaAnterior?.[s.id] ?? s.tempoMedioMin]),
    ),
  };
}

function estadoValido(obj) {
  return obj && typeof obj.dia === 'string' && Array.isArray(obj.senhas) && Array.isArray(obj.guiches)
    && obj.sequencias && obj.mediaServico && Array.isArray(obj.chamadas);
}

// Lê o arquivo. Sem arquivo, arquivo quebrado ou dia diferente: começa um dia novo.
// Na virada do dia as médias aprendidas ficam; senhas, sequências e histórico zeram; guichês fecham.
export function carregarEstado(arquivo, agora = () => new Date()) {
  const hoje = diaDe(agora());
  let gravado = null;
  try {
    gravado = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  } catch {
    return criarEstadoInicial(hoje);
  }
  if (!estadoValido(gravado)) return criarEstadoInicial(hoje);
  if (gravado.dia !== hoje) return criarEstadoInicial(hoje, gravado.mediaServico);
  return gravado;
}

export function resetarEstado(estado, agora = () => new Date()) {
  Object.assign(estado, criarEstadoInicial(diaDe(agora())));
  return estado;
}

export function criarPersistencia(arquivo) {
  let temporizador = null;

  function salvarAgora(estado) {
    fs.mkdirSync(path.dirname(arquivo), { recursive: true });
    fs.writeFileSync(arquivo, JSON.stringify(estado, null, 2));
  }

  // Junta várias alterações seguidas numa gravação só.
  function salvar(estado) {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => salvarAgora(estado), 200);
    temporizador.unref?.();
  }

  return { salvar, salvarAgora, arquivo };
}
