import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarApp } from '../src/app.js';
import { carregarEstado, criarEstadoInicial, criarPersistencia, diaDe } from '../src/estado.js';
import { Notificador } from '../src/notificacoes.js';

// Relógio de mentira: os testes avançam o tempo em vez de esperar.
function criarRelogio(inicio = '2026-11-30T09:00:00') {
  let t = new Date(inicio).getTime();
  return { agora: () => new Date(t), avancar: (min) => { t += min * 60000; } };
}

async function subir(t, { aoSalvar, estado, notificador } = {}) {
  const relogio = criarRelogio();
  estado ??= criarEstadoInicial(diaDe(relogio.agora()));
  const app = criarApp({ estado, agora: relogio.agora, aoSalvar, notificador });
  const servidor = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  const base = `http://127.0.0.1:${servidor.address().port}`;
  t.after(() => new Promise((ok) => { app.locals.barramento.fechar(); servidor.close(ok); }));

  const api = async (metodo, rota, corpo) => {
    const r = await fetch(base + rota, {
      method: metodo,
      headers: { 'content-type': 'application/json' },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    return { status: r.status, corpo: await r.json() };
  };
  const senha = (servicoId, tipo = 'normal', origem = 'totem') => api('POST', '/api/senhas', { servicoId, tipo, origem });
  const abrir = (g, atendente = 'Ana') => api('POST', `/api/guiches/${g}/abrir`, { atendente });
  const acao = (g, nome) => api('POST', `/api/guiches/${g}/${nome}`);
  return { relogio, estado, base, api, senha, abrir, acao };
}

describe('1. numeração das senhas', () => {
  test('sequencial por serviço e tipo: CN-001, CN-002, CP-001, AN-001', async (t) => {
    const { senha } = await subir(t);
    assert.equal((await senha('caixa')).corpo.codigo, 'CN-001');
    assert.equal((await senha('caixa')).corpo.codigo, 'CN-002');
    assert.equal((await senha('caixa', 'prioritaria')).corpo.codigo, 'CP-001');
    const r = await senha('atendimento', 'normal', 'celular');
    assert.equal(r.status, 201);
    assert.equal(r.corpo.codigo, 'AN-001');
    assert.equal(r.corpo.origem, 'celular');
    assert.equal(r.corpo.status, 'aguardando');
  });

  test('serviço inexistente dá 404 e tipo inválido dá 400', async (t) => {
    const { api } = await subir(t);
    assert.equal((await api('POST', '/api/senhas', { servicoId: 'rx' })).status, 404);
    assert.equal((await api('POST', '/api/senhas', { servicoId: 'caixa', tipo: 'vip' })).status, 400);
  });
});

describe('2 e 3. prioridade com envelhecimento', () => {
  test('prioritária recém-chegada passa na frente de normal esperando há 5 min', async (t) => {
    const { senha, abrir, acao, relogio } = await subir(t);
    await abrir('g1');
    await senha('caixa', 'normal');
    relogio.avancar(5);
    await senha('caixa', 'prioritaria');
    const r = await acao('g1', 'chamar');
    assert.equal(r.status, 200);
    assert.equal(r.corpo.senha.codigo, 'CP-001');
    assert.equal(r.corpo.guiche.status, 'chamando');
  });

  test('normal com 20 min passa na frente de prioritária com 4 min (anti-inanição)', async (t) => {
    const { senha, abrir, acao, relogio, api } = await subir(t);
    await abrir('g1');
    await senha('caixa', 'normal');
    relogio.avancar(16);
    await senha('caixa', 'prioritaria');
    relogio.avancar(4);
    const fila = (await api('GET', '/api/guiches/g1/fila')).corpo;
    assert.deepEqual(fila.map((s) => [s.codigo, s.pontuacao]), [['CN-001', 20], ['CP-001', 19]]);
    assert.equal((await acao('g1', 'chamar')).corpo.senha.codigo, 'CN-001');
  });
});

describe('4, 5 e 6. regras de quem pode chamar', () => {
  test('guichê só chama serviços que atende', async (t) => {
    const { senha, abrir, acao } = await subir(t);
    await abrir('g1');                       // g1 atende só caixa
    await senha('atendimento', 'prioritaria');
    assert.equal((await acao('g1', 'chamar')).status, 409);
    await senha('caixa');
    assert.equal((await acao('g1', 'chamar')).corpo.senha.codigo, 'CN-001');
  });

  test('fila vazia responde 409', async (t) => {
    const { abrir, acao } = await subir(t);
    await abrir('g4');
    const r = await acao('g4', 'chamar');
    assert.equal(r.status, 409);
    assert.equal(r.corpo.erro, 'fila vazia');
  });

  test('guichê fechado ou já ocupado não chama', async (t) => {
    const { senha, abrir, acao } = await subir(t);
    await senha('caixa');
    await senha('caixa');
    assert.equal((await acao('g1', 'chamar')).status, 409);          // fechado
    await abrir('g1');
    assert.equal((await acao('g1', 'chamar')).status, 200);
    assert.equal((await acao('g1', 'chamar')).status, 409);          // já está com CN-001
    assert.equal((await acao('g1', 'fechar')).status, 409);          // não fecha com senha na mão
    assert.equal((await acao('g1', 'iniciar')).status, 200);
    assert.equal((await acao('g1', 'chamar')).status, 409);          // atendendo
  });

  test('abrir sem nome do atendente dá 400; guichê inexistente dá 404', async (t) => {
    const { api } = await subir(t);
    assert.equal((await api('POST', '/api/guiches/g1/abrir', {})).status, 400);
    assert.equal((await api('POST', '/api/guiches/g9/abrir', { atendente: 'x' })).status, 404);
  });
});

describe('7. ciclo completo no guichê', () => {
  test('chamar, iniciar e finalizar atualiza a média móvel (5 -> 6,5) e libera o guichê', async (t) => {
    const { senha, abrir, acao, relogio, api } = await subir(t);
    await abrir('g1', 'Bruno');
    await senha('caixa');
    await acao('g1', 'chamar');
    relogio.avancar(1);
    const ini = await acao('g1', 'iniciar');
    assert.equal(ini.corpo.senha.status, 'em_atendimento');
    assert.equal(ini.corpo.guiche.status, 'atendendo');
    relogio.avancar(10);
    const fim = await acao('g1', 'finalizar');
    assert.equal(fim.status, 200);
    assert.equal(fim.corpo.duracaoMin, 10);
    assert.equal(fim.corpo.senha.status, 'finalizada');
    assert.equal(fim.corpo.guiche.status, 'livre');
    assert.equal(fim.corpo.guiche.senhaAtualId, null);

    const caixa = (await api('GET', '/api/servicos')).corpo.find((s) => s.id === 'caixa');
    assert.equal(caixa.mediaMin, 6.5);
    assert.equal(caixa.guichesAbertos, 1);

    const g = (await api('GET', '/api/guiches')).corpo.find((x) => x.id === 'g1');
    assert.equal(g.atendente, 'Bruno');
    assert.equal(g.senhaAtual, null);
  });
});

describe('8. previsão de espera', () => {
  test('cai pela metade ao abrir o segundo guichê do serviço', async (t) => {
    const { senha, abrir, api } = await subir(t);
    const s1 = (await senha('caixa')).corpo;
    assert.ok(s1.aviso, 'sem guichê aberto deve avisar');
    await abrir('g1');
    const s2 = (await senha('caixa')).corpo;
    assert.equal(s2.posicao, 2);
    assert.equal(s2.previsaoMin, 10);        // 2 senhas * 5 min / 1 guichê
    assert.equal(s2.aviso, null);
    await abrir('g2');
    const de_novo = (await api('GET', `/api/senhas/${s2.id}`)).corpo;
    assert.equal(de_novo.previsaoMin, 5);    // 2 * 5 / 2
    assert.equal(de_novo.posicao, 2);
  });
});

describe('9. rechamar e ausente', () => {
  test('rechama até 3 chamadas; a 4ª dá 409; ausente libera o guichê', async (t) => {
    const { senha, abrir, acao, api } = await subir(t);
    await abrir('g1');
    await senha('caixa');
    await acao('g1', 'chamar');
    assert.equal((await acao('g1', 'rechamar')).corpo.senha.chamadas, 2);
    assert.equal((await acao('g1', 'rechamar')).corpo.senha.chamadas, 3);
    const quarta = await acao('g1', 'rechamar');
    assert.equal(quarta.status, 409);
    assert.match(quarta.corpo.erro, /ausente/);

    const aus = await acao('g1', 'ausente');
    assert.equal(aus.corpo.senha.status, 'ausente');
    assert.equal(aus.corpo.guiche.status, 'livre');
    assert.equal((await acao('g1', 'ausente')).status, 409);

    const painel = (await api('GET', '/api/painel')).corpo;
    assert.equal(painel.atual, null);
    assert.equal(painel.historico.length, 1);
    assert.equal(painel.historico[0].codigo, 'CN-001');
    assert.equal(painel.historico[0].chamadas, 3);
  });

  test('senha finalizada sai do destaque do painel; volta a chamada ativa de outro guichê', async (t) => {
    const { senha, abrir, acao, api } = await subir(t);
    await abrir('g1');
    await abrir('g2', 'Bia');
    await senha('caixa');
    await senha('caixa');
    await acao('g1', 'chamar');
    await acao('g2', 'chamar');
    assert.equal((await api('GET', '/api/painel')).corpo.atual.codigo, 'CN-002');

    await acao('g2', 'iniciar');
    await acao('g2', 'finalizar');
    let painel = (await api('GET', '/api/painel')).corpo;
    assert.equal(painel.atual.codigo, 'CN-001');
    assert.deepEqual(painel.historico.map((c) => c.codigo), ['CN-002']);

    await acao('g1', 'iniciar');
    await acao('g1', 'finalizar');
    painel = (await api('GET', '/api/painel')).corpo;
    assert.equal(painel.atual, null);
    assert.deepEqual(painel.historico.map((c) => c.codigo), ['CN-002', 'CN-001']);
  });
});

describe('9b. serviços do guichê', () => {
  test('senha tirada antes de abrir o guichê entra na fila dele; abrir pode escolher os serviços', async (t) => {
    const { senha, abrir, acao, api } = await subir(t);
    const minha = (await senha('atendimento', 'normal', 'celular')).corpo;
    assert.match(minha.aviso, /guardada/);

    await abrir('g1');                       // g1 atende só caixa: a senha não aparece
    assert.equal((await api('GET', '/api/guiches/g1/fila')).corpo.length, 0);

    const r = await api('POST', '/api/guiches/g1/abrir', { atendente: 'Ana', servicos: ['caixa', 'atendimento'] });
    assert.deepEqual(r.corpo.servicos, ['caixa', 'atendimento']);
    assert.equal((await api('GET', '/api/guiches/g1/fila')).corpo[0].id, minha.id);
    assert.equal((await api('GET', `/api/senhas/${minha.id}`)).corpo.aviso, null);
    assert.equal((await acao('g1', 'chamar')).corpo.senha.id, minha.id);
  });

  test('lista de serviços vazia ou com serviço inexistente dá 400', async (t) => {
    const { api } = await subir(t);
    assert.equal((await api('POST', '/api/guiches/g1/abrir', { atendente: 'Ana', servicos: [] })).status, 400);
    assert.equal((await api('POST', '/api/guiches/g1/abrir', { atendente: 'Ana', servicos: ['rx'] })).status, 400);
  });
});

describe('9c. notificação no celular (push)', () => {
  // envio de mentira: guarda o que seria mandado ao serviço de push
  function notificadorDeTeste() {
    const enviados = [];
    const notificador = new Notificador({ enviar: async (inscricao, corpo) => { enviados.push({ para: inscricao.endpoint, ...JSON.parse(corpo) }); } });
    return { notificador, enviados };
  }
  const inscricao = (n) => ({ endpoint: `https://push.exemplo/${n}`, keys: { p256dh: 'p', auth: 'a' } });
  const esperar = () => new Promise((ok) => setImmediate(ok));

  test('avisa quando chega perto e quando é chamada, uma vez cada', async (t) => {
    const { notificador, enviados } = notificadorDeTeste();
    const { senha, abrir, acao, api } = await subir(t, { notificador });
    assert.ok((await api('GET', '/api/push/chave')).corpo.chave);

    await senha('caixa'); await senha('caixa');
    const minha = (await senha('caixa', 'normal', 'celular')).corpo;     // 3ª da fila
    assert.equal((await api('POST', `/api/senhas/${minha.id}/push`, { inscricao: inscricao(1) })).status, 201);
    await abrir('g1');
    await esperar();
    assert.equal(enviados.length, 0);                                     // 3º não é "perto"

    await acao('g1', 'chamar');                                           // agora é a 2ª
    await esperar();
    assert.equal(enviados.length, 1);
    assert.match(enviados[0].titulo, /Prepare-se/);
    assert.match(enviados[0].corpo, /Falta 1 pessoa/);

    await acao('g1', 'iniciar'); await acao('g1', 'finalizar');
    await acao('g1', 'chamar'); await acao('g1', 'iniciar'); await acao('g1', 'finalizar');
    await esperar();
    assert.equal(enviados.length, 1);                                     // "perto" não repete

    await acao('g1', 'chamar');
    await acao('g1', 'rechamar');
    await esperar();
    assert.equal(enviados.length, 3);
    assert.equal(enviados[1].titulo, `Sua vez! ${minha.codigo}`);
    assert.match(enviados[1].corpo, /Guichê 1/);
    assert.match(enviados[2].corpo, /2ª chamada/);
    assert.ok(enviados.every((e) => e.para === 'https://push.exemplo/1' && e.senhaId === minha.id));
  });

  test('inscrição inválida dá 400, senha inexistente 404 e sem notificador 503', async (t) => {
    const { notificador } = notificadorDeTeste();
    const { senha, api } = await subir(t, { notificador });
    const s = (await senha('caixa')).corpo;
    assert.equal((await api('POST', `/api/senhas/${s.id}/push`, { inscricao: { endpoint: 'x' } })).status, 400);
    assert.equal((await api('POST', '/api/senhas/nada/push', { inscricao: inscricao(2) })).status, 404);

    const sem = await subir(t);
    assert.equal((await sem.api('GET', '/api/push/chave')).status, 503);
  });

  test('teste de notificação manda direto e fica no histórico, sem mexer na fila', async (t) => {
    const { notificador, enviados } = notificadorDeTeste();
    const { api } = await subir(t, { notificador });
    const r = await api('POST', '/api/push/teste', { inscricao: inscricao(3) });
    assert.equal(r.status, 200);
    assert.equal(enviados[0].titulo, 'FilaZero: teste');
    const st = (await api('GET', '/api/push/status')).corpo;
    assert.equal(st.inscritos, 0);
    assert.equal(st.envios[0].motivo, 'teste');
    assert.equal(st.envios[0].ok, true);
    assert.equal((await api('GET', '/api/servicos')).corpo.reduce((n, s) => n + s.aguardando, 0), 0);
  });
});

describe('10b. virada do dia às 22h', () => {
  test('dia do atendimento no fuso de Salvador, qualquer que seja o fuso do servidor', () => {
    assert.equal(diaDe('2026-11-30T21:59:00-03:00'), '2026-11-30');
    assert.equal(diaDe('2026-11-30T22:00:00-03:00'), '2026-12-01');
    assert.equal(diaDe('2026-11-30T23:30:00Z'), '2026-11-30');      // 20h30 em Salvador
    assert.equal(diaDe('2026-12-01T01:30:00Z'), '2026-12-01');      // 22h30 em Salvador
    assert.equal(diaDe('2026-12-31T22:10:00-03:00'), '2027-01-01');
    assert.equal(diaDe('2026-11-30T22:10:00-03:00', { horaVirada: 0 }), '2026-11-30');
  });

  test('com a API ligada, às 22h a fila zera, as telas recebem reset e a média fica', async (t) => {
    const relogio = criarRelogio('2026-11-30T21:40:00-03:00');
    const estado = criarEstadoInicial(diaDe(relogio.agora()));
    const app = criarApp({ estado, agora: relogio.agora });
    const servidor = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
    t.after(() => new Promise((ok) => { app.locals.barramento.fechar(); servidor.close(ok); }));
    const base = `http://127.0.0.1:${servidor.address().port}`;
    const post = (r, b) => fetch(base + r, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b ?? {}) });

    await post('/api/senhas', { servicoId: 'caixa' });
    await post('/api/guiches/g1/abrir', { atendente: 'Ana' });
    estado.mediaServico.caixa = 7.5;
    relogio.avancar(15);                                               // 21h55
    assert.equal((await (await fetch(base + '/api/saude')).json()).dia, '2026-11-30');
    assert.equal(estado.senhas.length, 1);

    const eventos = [];
    app.locals.barramento.emitir = (nome, dados) => eventos.push({ nome, dados });
    relogio.avancar(10);                                               // 22h05
    app.locals.conferirVirada();                                       // o que o servidor faz a cada minuto
    assert.equal(estado.dia, '2026-12-01');
    assert.equal(estado.senhas.length, 0);
    assert.equal(estado.guiches[0].status, 'fechado');
    assert.equal(estado.mediaServico.caixa, 7.5);
    assert.equal(eventos[0].nome, 'reset');

    const nova = await (await post('/api/senhas', { servicoId: 'caixa' })).json();
    assert.equal(nova.codigo, 'CN-001');
  });
});

describe('10. persistência e reset', () => {
  test('estado gravado em arquivo volta ao recarregar; reset zera tudo', async (t) => {
    const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'filazero-'));
    const arquivo = path.join(pasta, 'estado.json');
    t.after(() => fs.rmSync(pasta, { recursive: true, force: true }));
    const persistencia = criarPersistencia(arquivo);

    const { senha, abrir, acao, api, relogio, estado } = await subir(t, { aoSalvar: persistencia.salvar });
    await abrir('g1', 'Carla');
    await senha('caixa');
    await senha('caixa', 'prioritaria');
    await acao('g1', 'chamar');
    await new Promise((ok) => setTimeout(ok, 300));   // espera o debounce de 200 ms gravar
    assert.ok(fs.existsSync(arquivo));

    const relido = carregarEstado(arquivo, relogio.agora);
    assert.equal(relido.senhas.length, 2);
    assert.deepEqual(relido.sequencias, { 'caixa:normal': 1, 'caixa:prioritaria': 1 });
    assert.equal(relido.guiches[0].atendente, 'Carla');
    assert.equal(relido.chamadas[0].codigo, 'CP-001');

    // dia diferente: senhas somem, guichês fecham, média aprendida fica
    const amanha = () => new Date(relogio.agora().getTime() + 24 * 60 * 60000);
    const outroDia = carregarEstado(arquivo, amanha);
    assert.equal(outroDia.senhas.length, 0);
    assert.equal(outroDia.guiches[0].status, 'fechado');

    const r = await api('POST', '/api/reset');
    assert.equal(r.status, 200);
    assert.equal(estado.senhas.length, 0);
    assert.deepEqual(estado.sequencias, {});
    assert.equal(estado.chamadas.length, 0);
    assert.ok(estado.guiches.every((g) => g.status === 'fechado' && g.atendente === null));
    assert.equal((await senha('caixa')).corpo.codigo, 'CN-001');
  });

  test('arquivo inexistente ou corrompido começa um dia limpo', async () => {
    const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'filazero-'));
    const arquivo = path.join(pasta, 'estado.json');
    assert.equal(carregarEstado(arquivo).senhas.length, 0);
    fs.writeFileSync(arquivo, '{ isso não é json');
    assert.equal(carregarEstado(arquivo).guiches.length, 4);
    fs.rmSync(pasta, { recursive: true, force: true });
  });
});

describe('11. relatório e alertas', () => {
  test('as contas fecham e a espera acima de 20 min gera alerta', async (t) => {
    const { senha, abrir, acao, relogio, api } = await subir(t);
    await abrir('g1');
    await senha('caixa');                    // CN-001: vai ser finalizada
    await senha('caixa', 'prioritaria');     // CP-001: vai ser ausente
    await senha('caixa');                    // CN-002: fica esperando 25 min
    await senha('atendimento');              // AN-001: fica esperando, sem guichê

    await acao('g1', 'chamar');              // CP-001 (prioritária)
    await acao('g1', 'ausente');
    relogio.avancar(2);
    await acao('g1', 'chamar');              // CN-001
    await acao('g1', 'iniciar');
    relogio.avancar(8);
    await acao('g1', 'finalizar');
    relogio.avancar(15);

    const rel = (await api('GET', '/api/relatorio')).corpo;
    const { totais } = rel;
    assert.equal(totais.emitidas, 4);
    assert.equal(totais.emitidas, totais.finalizadas + totais.ausentes + totais.aguardando + totais.emAtendimento);
    assert.deepEqual([totais.finalizadas, totais.ausentes, totais.aguardando, totais.emAtendimento], [1, 1, 2, 0]);

    const caixa = rel.porServico.find((p) => p.servicoId === 'caixa');
    assert.equal(caixa.emitidas, 3);
    assert.equal(caixa.atendimentoMedioMin, 8);
    assert.equal(caixa.esperaMediaMin, 1);   // CP-001 esperou 0, CN-001 esperou 2
    assert.equal(caixa.maiorEsperaAtualMin, 25);

    assert.equal(rel.porGuiche[0].finalizadas, 1);
    assert.equal(rel.porTipo.prioritaria.emitidas, 1);
    assert.equal(rel.porTipo.normal.emitidas, 3);

    assert.equal(rel.alertas.length, 2);     // caixa (25 min) e atendimento (25 min)
    assert.equal(rel.alertas[0].sugestao, 'Abra outro guichê para Caixa');
    assert.equal(rel.alertas[0].esperandoHa, 25);
  });
});

describe('eventos em tempo real (SSE)', () => {
  test('ao conectar recebe o estado; ao criar senha recebe senha_criada', async (t) => {
    const { base, senha } = await subir(t);
    const controle = new AbortController();
    const resposta = await fetch(`${base}/api/eventos`, { signal: controle.signal });
    assert.match(resposta.headers.get('content-type'), /text\/event-stream/);
    const leitor = resposta.body.getReader();
    const decodificar = new TextDecoder();

    let texto = decodificar.decode((await leitor.read()).value);
    assert.match(texto, /^event: estado\n/);
    assert.match(texto, /"aguardandoPorServico"/);

    await senha('informacoes');
    texto = decodificar.decode((await leitor.read()).value);
    assert.match(texto, /^event: senha_criada\n/);
    assert.match(texto, /"codigo":"IN-001"/);
    controle.abort();
  });
});
