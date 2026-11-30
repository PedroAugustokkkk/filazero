// Regras da fila. Nada aqui depende do Express nem de arquivo: recebe o estado e uma data.
import { ALFA, BONUS_PRIORIDADE_MIN } from './config.js';

export function minutosEntre(inicio, fim) {
  return (new Date(fim).getTime() - new Date(inicio).getTime()) / 60000;
}

export function calcularPontuacao(senha, agora) {
  const espera = minutosEntre(senha.criadaEm, agora);
  const bonus = senha.tipo === 'prioritaria' ? BONUS_PRIORIDADE_MIN : 0;
  return espera + bonus;
}

// Maior pontuação primeiro; no empate, quem chegou antes.
export function ordenarFila(senhas, agora) {
  return senhas
    .map((senha) => ({ senha, pontuacao: calcularPontuacao(senha, agora) }))
    .sort((a, b) => b.pontuacao - a.pontuacao || a.senha.criadaEm.localeCompare(b.senha.criadaEm));
}

export function candidatasDoGuiche(senhas, guiche) {
  return senhas.filter((s) => s.status === 'aguardando' && guiche.servicos.includes(s.servicoId));
}

export function escolherProxima(senhas, guiche, agora) {
  const fila = ordenarFila(candidatasDoGuiche(senhas, guiche), agora);
  return fila.length ? fila[0].senha : null;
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

// Média móvel exponencial. Atendimento curto demais foi engano de clique e não entra.
export function atualizarMedia(mediaAtual, duracaoMin) {
  if (duracaoMin < 0.2) return mediaAtual;
  return ALFA * duracaoMin + (1 - ALFA) * mediaAtual;
}

export function proximoCodigo(estado, servico, tipo) {
  const chave = `${servico.id}:${tipo}`;
  const n = (estado.sequencias[chave] ?? 0) + 1;
  estado.sequencias[chave] = n;
  const letraTipo = tipo === 'prioritaria' ? 'P' : 'N';
  return `${servico.letra}${letraTipo}-${String(n).padStart(3, '0')}`;
}
