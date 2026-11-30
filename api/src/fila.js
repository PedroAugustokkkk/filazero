// Regras da fila. Nada aqui depende do Express nem de arquivo: recebe o estado e uma data.
// As senhas e os guichês continuam objetos simples (são eles que vão para o JSON);
// as classes abaixo guardam as regras que agem sobre eles.
import { ALFA, BONUS_PRIORIDADE_MIN } from './config.js';

export function minutosEntre(inicio, fim) {
  return (new Date(fim).getTime() - new Date(inicio).getTime()) / 60000;
}

// ---------------------------------------------------------------- tipos de senha
// Cada tipo sabe a própria letra e o próprio bônus. A pontuação é a mesma conta
// para todos; só o bônus muda, e quem decide é a subclasse (polimorfismo).
export class TipoDeSenha {
  constructor(id, letra) {
    this.id = id;
    this.letra = letra;
  }

  bonusMin() {
    return 0;
  }

  pontuacao(senha, agora) {
    return minutosEntre(senha.criadaEm, agora) + this.bonusMin();
  }
}

export class TipoNormal extends TipoDeSenha {
  constructor() {
    super('normal', 'N');
  }
}

export class TipoPrioritario extends TipoDeSenha {
  #bonus;

  constructor(bonus = BONUS_PRIORIDADE_MIN) {
    super('prioritaria', 'P');
    this.#bonus = bonus;
  }

  bonusMin() {
    return this.#bonus;
  }
}

export const TIPOS_DE_SENHA = Object.freeze({
  normal: new TipoNormal(),
  prioritaria: new TipoPrioritario(),
});

// Tipo desconhecido conta como normal, como sempre foi.
export const tipoDaSenha = (tipo) => TIPOS_DE_SENHA[tipo] ?? TIPOS_DE_SENHA.normal;

export function calcularPontuacao(senha, agora) {
  return tipoDaSenha(senha.tipo).pontuacao(senha, agora);
}

// Maior pontuação primeiro; no empate, quem chegou antes.
export function ordenarFila(senhas, agora) {
  return senhas
    .map((senha) => ({ senha, pontuacao: calcularPontuacao(senha, agora) }))
    .sort((a, b) => b.pontuacao - a.pontuacao || a.senha.criadaEm.localeCompare(b.senha.criadaEm));
}

// ---------------------------------------------------------------- fila de um guichê
// O que um guichê enxerga: as senhas aguardando nos serviços que ele atende.
export class FilaDoGuiche {
  constructor(senhas, guiche) {
    this.senhas = senhas;
    this.guiche = guiche;
  }

  candidatas() {
    return this.senhas.filter((s) => s.status === 'aguardando' && this.guiche.servicos.includes(s.servicoId));
  }

  ordenada(agora) {
    return ordenarFila(this.candidatas(), agora);
  }

  proxima(agora) {
    const fila = this.ordenada(agora);
    return fila.length ? fila[0].senha : null;
  }
}

export function candidatasDoGuiche(senhas, guiche) {
  return new FilaDoGuiche(senhas, guiche).candidatas();
}

export function escolherProxima(senhas, guiche, agora) {
  return new FilaDoGuiche(senhas, guiche).proxima(agora);
}

export function contarGuichesAbertos(guiches, servicoId) {
  return guiches.filter((g) => g.status !== 'fechado' && g.servicos.includes(servicoId)).length;
}

export function calcularPosicaoEPrevisao(senha, estado, agora) {
  const minha = calcularPontuacao(senha, agora);
  const minhaOrdem = estado.senhas.indexOf(senha);
  // Empate de pontuação: quem chegou antes está na frente (pelo horário e, no mesmo instante, pela ordem de emissão).
  const chegouAntes = (outra, ordem) =>
    outra.criadaEm < senha.criadaEm || (outra.criadaEm === senha.criadaEm && ordem < minhaOrdem);
  const naFrente = estado.senhas.filter((outra, ordem) => {
    if (outra.id === senha.id || outra.status !== 'aguardando' || outra.servicoId !== senha.servicoId) return false;
    const dela = calcularPontuacao(outra, agora);
    return dela > minha || (dela === minha && chegouAntes(outra, ordem));
  }).length;

  const posicao = 1 + naFrente;
  const guichesAbertos = contarGuichesAbertos(estado.guiches, senha.servicoId);
  const media = estado.mediaServico[senha.servicoId];
  const previsaoMin = Math.round((posicao * media) / Math.max(1, guichesAbertos));

  return {
    posicao,
    previsaoMin,
    guichesAbertos,
    aviso: guichesAbertos === 0
      ? 'Nenhum guichê atendendo este serviço agora. Sua senha está guardada e entra na vez assim que um guichê abrir.'
      : null,
  };
}

// ---------------------------------------------------------------- média móvel
// Média móvel exponencial. Atendimento curto demais foi engano de clique e não entra.
export class MediaMovel {
  constructor(alfa = ALFA, minimoMin = 0.2) {
    this.alfa = alfa;
    this.minimoMin = minimoMin;
  }

  atualizar(mediaAtual, duracaoMin) {
    if (duracaoMin < this.minimoMin) return mediaAtual;
    return this.alfa * duracaoMin + (1 - this.alfa) * mediaAtual;
  }
}

const mediaMovel = new MediaMovel();

export function atualizarMedia(mediaAtual, duracaoMin) {
  return mediaMovel.atualizar(mediaAtual, duracaoMin);
}

export function proximoCodigo(estado, servico, tipo) {
  const chave = `${servico.id}:${tipo}`;
  const n = (estado.sequencias[chave] ?? 0) + 1;
  estado.sequencias[chave] = n;
  const letraTipo = tipoDaSenha(tipo).letra;
  return `${servico.letra}${letraTipo}-${String(n).padStart(3, '0')}`;
}
