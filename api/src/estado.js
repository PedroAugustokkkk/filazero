import fs from 'node:fs';
import path from 'node:path';
import { FUSO, GUICHES_PADRAO, HORA_VIRADA, SERVICOS_PADRAO } from './config.js';

// Data e hora no fuso do estabelecimento, qualquer que seja o fuso do servidor.
function partesNoFuso(data, fuso) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(data));
  const p = Object.fromEntries(partes.map((x) => [x.type, Number(x.value)]));
  return { ano: p.year, mes: p.month, dia: p.day, hora: p.hour };
}

// Dia do atendimento. Com a virada às 22h, 21h59 do dia 30 ainda é dia 30 e 22h00 já é dia 1º.
export function diaDe(data, { fuso = FUSO, horaVirada = HORA_VIRADA } = {}) {
  const { ano, mes, dia, hora } = partesNoFuso(data, fuso);
  const virou = horaVirada > 0 && hora >= horaVirada;
  return new Date(Date.UTC(ano, mes - 1, dia + (virou ? 1 : 0))).toISOString().slice(0, 10);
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

// Com a API ligada: se passou da hora da virada, começa o dia novo no mesmo objeto.
// Igual à virada na subida, as médias aprendidas ficam. Devolve true se virou.
export function virarDiaSePreciso(estado, agora = () => new Date()) {
  const hoje = diaDe(agora());
  if (estado.dia === hoje) return false;
  Object.assign(estado, criarEstadoInicial(hoje, estado.mediaServico));
  return true;
}

export function resetarEstado(estado, agora = () => new Date()) {
  Object.assign(estado, criarEstadoInicial(diaDe(agora())));
  return estado;
}

// Grava o estado em arquivo. `salvar` e `salvarAgora` são campos-seta porque a
// API recebe `persistencia.salvar` solto, como callback, e o `this` precisa ir junto.
export class Persistencia {
  #temporizador = null;

  constructor(arquivo) {
    this.arquivo = arquivo;
  }

  salvarAgora = (estado) => {
    fs.mkdirSync(path.dirname(this.arquivo), { recursive: true });
    fs.writeFileSync(this.arquivo, JSON.stringify(estado, null, 2));
  };

  // Junta várias alterações seguidas numa gravação só.
  salvar = (estado) => {
    clearTimeout(this.#temporizador);
    this.#temporizador = setTimeout(() => this.salvarAgora(estado), 200);
    this.#temporizador.unref?.();
  };
}

export function criarPersistencia(arquivo) {
  return new Persistencia(arquivo);
}
