import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  atualizarMedia, calcularPontuacao, calcularPosicaoEPrevisao, escolherProxima, proximoCodigo,
} from '../src/fila.js';
import { criarEstadoInicial } from '../src/estado.js';

const T0 = new Date('2026-11-30T09:00:00');
const minutosDepois = (min) => new Date(T0.getTime() + min * 60000);
const senha = (id, tipo, criadaEmMin, servicoId = 'caixa') => ({
  id, codigo: id, tipo, servicoId, status: 'aguardando', criadaEm: minutosDepois(criadaEmMin).toISOString(),
});
const guicheCaixa = { id: 'g1', servicos: ['caixa'], status: 'livre' };

describe('pontuação com envelhecimento', () => {
  test('normal vale os minutos de espera; prioritária ganha 15 min de bônus', () => {
    const agora = minutosDepois(10);
    assert.equal(calcularPontuacao(senha('a', 'normal', 0), agora), 10);
    assert.equal(calcularPontuacao(senha('b', 'prioritaria', 0), agora), 25);
  });

  test('prioritária recém-chegada passa na frente de normal com 5 min', () => {
    const fila = [senha('n', 'normal', 0), senha('p', 'prioritaria', 5)];
    assert.equal(escolherProxima(fila, guicheCaixa, minutosDepois(5)).id, 'p');
  });

  test('normal com 20 min passa na frente de prioritária com 4 min (sem inanição)', () => {
    const fila = [senha('n', 'normal', 0), senha('p', 'prioritaria', 16)];
    assert.equal(escolherProxima(fila, guicheCaixa, minutosDepois(20)).id, 'n');
  });

  test('empate de pontuação: a mais antiga primeiro', () => {
    const fila = [senha('p', 'prioritaria', 15), senha('n', 'normal', 0)];
    // aos 30 min: normal = 30, prioritária = 15 + 15 = 30
    assert.equal(escolherProxima(fila, guicheCaixa, minutosDepois(30)).id, 'n');
  });

  test('guichê só enxerga senhas dos serviços que atende', () => {
    const fila = [senha('a', 'prioritaria', 0, 'atendimento'), senha('c', 'normal', 1, 'caixa')];
    assert.equal(escolherProxima(fila, guicheCaixa, minutosDepois(5)).id, 'c');
    assert.equal(escolherProxima([fila[0]], guicheCaixa, minutosDepois(5)), null);
  });

  test('senha que não está aguardando não entra na escolha', () => {
    const fila = [{ ...senha('x', 'normal', 0), status: 'finalizada' }];
    assert.equal(escolherProxima(fila, guicheCaixa, minutosDepois(5)), null);
  });
});

describe('média móvel do atendimento', () => {
  test('5 min com um atendimento de 10 min vira 6,5', () => {
    assert.ok(Math.abs(atualizarMedia(5, 10) - 6.5) < 1e-9);
  });
  test('atendimento de menos de 0,2 min é ignorado', () => {
    assert.equal(atualizarMedia(5, 0.1), 5);
  });
});

describe('códigos das senhas', () => {
  test('sequência separada por serviço e tipo', () => {
    const estado = criarEstadoInicial('2026-11-30');
    const caixa = estado.servicos[0];
    const atend = estado.servicos[1];
    assert.equal(proximoCodigo(estado, caixa, 'normal'), 'CN-001');
    assert.equal(proximoCodigo(estado, caixa, 'normal'), 'CN-002');
    assert.equal(proximoCodigo(estado, caixa, 'prioritaria'), 'CP-001');
    assert.equal(proximoCodigo(estado, atend, 'normal'), 'AN-001');
  });
});

describe('posição e previsão', () => {
  test('posição conta quem tem pontuação maior; previsão divide pelos guichês abertos', () => {
    const estado = criarEstadoInicial('2026-11-30');
    estado.senhas.push(senha('a', 'normal', 0), senha('b', 'normal', 1), senha('c', 'prioritaria', 2));
    const agora = minutosDepois(3);

    let r = calcularPosicaoEPrevisao(estado.senhas[1], estado, agora);
    assert.equal(r.posicao, 3);              // c (prioritária) e a estão na frente de b
    assert.equal(r.guichesAbertos, 0);
    assert.equal(r.previsaoMin, 15);         // 3 * 5 min, com 0 guichês conta como 1
    assert.ok(r.aviso);

    estado.guiches[0].status = 'livre';
    estado.guiches[1].status = 'livre';
    r = calcularPosicaoEPrevisao(estado.senhas[1], estado, agora);
    assert.equal(r.previsaoMin, 8);          // 3 * 5 / 2 = 7,5 arredonda para 8
    assert.equal(r.aviso, null);
  });
});
