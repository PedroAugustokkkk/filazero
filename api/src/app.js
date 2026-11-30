import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import { MAX_CHAMADAS, VERSAO } from './config.js';
import {
  atualizarMedia, calcularPosicaoEPrevisao, calcularPontuacao, candidatasDoGuiche,
  contarGuichesAbertos, escolherProxima, minutosEntre, ordenarFila, proximoCodigo,
} from './fila.js';
import { resetarEstado, virarDiaSePreciso } from './estado.js';
import { criarBarramento } from './eventos.js';
import { montarRelatorio } from './relatorio.js';

const TIPOS = ['normal', 'prioritaria'];
const ORIGENS = ['totem', 'celular'];
const arred = (n) => Math.round(n * 10) / 10;

// `agora` é injetável para os testes simularem a passagem do tempo.
// `aoSalvar` recebe o estado a cada alteração (na produção, grava em arquivo).
// `notificador` (opcional) manda push para o celular; sem ele, as rotas de push respondem 503.
export function criarApp({ estado, agora = () => new Date(), aoSalvar = () => {}, notificador = null }) {
  const app = express();
  const barramento = criarBarramento();
  app.use(cors());
  app.use(express.json());

  // Virada do dia (22h): a primeira requisição depois dela zera o atendimento.
  // O servidor também chama isto a cada minuto, para as telas abertas zerarem sozinhas.
  function conferirVirada() {
    if (virarDiaSePreciso(estado, agora)) mudou('reset', { dia: estado.dia, virada: true });
  }
  app.use('/api', (req, res, next) => { conferirVirada(); next(); });

  const servicoPorId = (id) => estado.servicos.find((s) => s.id === id);
  const guichePorId = (id) => estado.guiches.find((g) => g.id === id);
  const senhaPorId = (id) => estado.senhas.find((s) => s.id === id);
  const senhaDoGuiche = (g) => (g.senhaAtualId ? senhaPorId(g.senhaAtualId) ?? null : null);
  const erro = (res, codigo, mensagem) => res.status(codigo).json({ erro: mensagem });

  // ---------------------------------------------------------------- visões (o que sai no JSON)
  function visaoServicos() {
    return estado.servicos.map((s) => ({
      ...s,
      aguardando: estado.senhas.filter((x) => x.servicoId === s.id && x.status === 'aguardando').length,
      mediaMin: arred(estado.mediaServico[s.id]),
      guichesAbertos: contarGuichesAbertos(estado.guiches, s.id),
    }));
  }

  function visaoGuiche(g) {
    return { ...g, senhaAtual: senhaDoGuiche(g) };
  }

  function visaoSenha(senha) {
    const guiche = senha.guicheId ? guichePorId(senha.guicheId) : null;
    const base = { ...senha, guicheNome: guiche ? guiche.nome : null, servicoNome: servicoPorId(senha.servicoId)?.nome ?? null };
    if (senha.status !== 'aguardando') return { ...base, posicao: null, previsaoMin: null, aviso: null };
    return { ...base, ...calcularPosicaoEPrevisao(senha, estado, agora()) };
  }

  // Em destaque só fica a chamada mais recente cuja senha ainda está no guichê;
  // finalizada ou ausente sai do destaque e vai para o histórico (uma linha por senha).
  function visaoPainel() {
    const vistas = new Set();
    const unicas = estado.chamadas.filter((c) => !vistas.has(c.senhaId) && vistas.add(c.senhaId));
    const ativa = (c) => ['chamada', 'em_atendimento'].includes(senhaPorId(c.senhaId)?.status);
    const atual = unicas.find(ativa) ?? null;
    return {
      atual,
      historico: unicas.filter((c) => c !== atual),
      aguardandoPorServico: estado.servicos.map((s) => ({
        servicoId: s.id,
        nome: s.nome,
        letra: s.letra,
        aguardando: estado.senhas.filter((x) => x.servicoId === s.id && x.status === 'aguardando').length,
      })),
    };
  }

  function mudou(evento, dados) {
    aoSalvar(estado);
    barramento.emitir(evento, { ...dados, painel: visaoPainel() });
    avisarPorPush(evento, dados);
  }

  // ---------------------------------------------------------------- push no celular
  const inscricaoValida = (i) => typeof i?.endpoint === 'string' && !!i.keys?.p256dh && !!i.keys?.auth;

  // Os mesmos dois avisos da tela do celular: "faltam 2" e "sua vez".
  function avisarQuemEstaPerto() {
    if (!notificador?.inscritos) return;
    for (const senha of estado.senhas) {
      if (senha.status !== 'aguardando' || !notificador.temInscricao(senha.id)) continue;
      const { posicao, guichesAbertos } = calcularPosicaoEPrevisao(senha, estado, agora());
      if (posicao > 2 || guichesAbertos === 0) continue;
      void notificador.avisar(senha.id, 'perto', {
        titulo: `Prepare-se: ${senha.codigo}`,
        corpo: posicao === 1 ? 'Você é o próximo. Fique perto do guichê.' : 'Falta 1 pessoa antes de você. Fique perto do guichê.',
      });
    }
  }

  function avisarPorPush(evento, dados) {
    if (!notificador) return;
    const senha = dados.senha;
    if (evento === 'senha_chamada' && senha) {
      void notificador.avisar(senha.id, `chamada:${senha.chamadas}`, {
        titulo: `Sua vez! ${senha.codigo}`,
        corpo: senha.chamadas > 1 ? `Vá ao ${senha.guicheNome}. Esta é a ${senha.chamadas}ª chamada.` : `Vá ao ${senha.guicheNome}.`,
      });
    }
    if (senha && (senha.status === 'finalizada' || senha.status === 'ausente')) notificador.esquecer(senha.id);
    avisarQuemEstaPerto();
  }

  function registrarChamada(senha, guiche) {
    estado.chamadas.unshift({
      senhaId: senha.id,
      codigo: senha.codigo,
      tipo: senha.tipo,
      servicoId: senha.servicoId,
      servicoNome: servicoPorId(senha.servicoId)?.nome ?? senha.servicoId,
      guicheId: guiche.id,
      guicheNome: guiche.nome,
      horario: agora().toISOString(),
      chamadas: senha.chamadas,
    });
    estado.chamadas = estado.chamadas.slice(0, 8);
  }

  // ---------------------------------------------------------------- rotas simples
  app.get('/api/saude', (req, res) => res.json({ ok: true, versao: VERSAO, dia: estado.dia }));
  app.get('/api/servicos', (req, res) => res.json(visaoServicos()));
  app.get('/api/guiches', (req, res) => res.json(estado.guiches.map(visaoGuiche)));
  app.get('/api/painel', (req, res) => res.json(visaoPainel()));
  app.get('/api/relatorio', (req, res) => res.json(montarRelatorio(estado, agora())));

  app.get('/api/eventos', (req, res) => {
    barramento.conectar(req, res, {
      painel: visaoPainel(),
      guiches: estado.guiches.map(visaoGuiche),
      servicos: visaoServicos(),
    });
  });

  app.post('/api/reset', (req, res) => {
    resetarEstado(estado, agora);
    mudou('reset', { dia: estado.dia });
    res.json({ ok: true, dia: estado.dia });
  });

  // ---------------------------------------------------------------- senhas
  app.post('/api/senhas', (req, res) => {
    const { servicoId, tipo = 'normal', origem = 'totem' } = req.body ?? {};
    const servico = servicoPorId(servicoId);
    if (!servico) return erro(res, 404, 'serviço não encontrado');
    if (!TIPOS.includes(tipo)) return erro(res, 400, `tipo inválido; use ${TIPOS.join(' ou ')}`);
    if (!ORIGENS.includes(origem)) return erro(res, 400, `origem inválida; use ${ORIGENS.join(' ou ')}`);

    const senha = {
      id: crypto.randomUUID().slice(0, 8),
      codigo: proximoCodigo(estado, servico, tipo),
      servicoId: servico.id,
      tipo,
      origem,
      status: 'aguardando',
      criadaEm: agora().toISOString(),
      chamadaEm: null,
      inicioEm: null,
      fimEm: null,
      guicheId: null,
      chamadas: 0,
    };
    estado.senhas.push(senha);
    const saida = visaoSenha(senha);
    mudou('senha_criada', { senha: saida });
    res.status(201).json(saida);
  });

  app.get('/api/push/chave', (req, res) => {
    if (!notificador) return erro(res, 503, 'notificações desligadas');
    res.json({ chave: notificador.chavePublica });
  });

  app.get('/api/push/status', (req, res) => {
    if (!notificador) return erro(res, 503, 'notificações desligadas');
    res.json({ inscritos: notificador.inscritos, envios: notificador.historico, celulares: notificador.relatos });
  });

  app.post('/api/push/relato', (req, res) => {
    if (!notificador) return erro(res, 503, 'notificações desligadas');
    notificador.relatar(req.body ?? {});
    res.status(204).end();
  });

  app.post('/api/push/teste', async (req, res) => {
    if (!notificador) return erro(res, 503, 'notificações desligadas');
    const inscricao = req.body?.inscricao;
    if (!inscricaoValida(inscricao)) return erro(res, 400, 'inscrição inválida');
    const r = await notificador.testar(inscricao);
    res.status(r.ok ? 200 : 502).json(r);
  });

  app.post('/api/senhas/:id/push', (req, res) => {
    if (!notificador) return erro(res, 503, 'notificações desligadas');
    const senha = senhaPorId(req.params.id);
    if (!senha) return erro(res, 404, 'senha não encontrada');
    const inscricao = req.body?.inscricao;
    if (!inscricaoValida(inscricao)) return erro(res, 400, 'inscrição inválida');
    notificador.inscrever(senha.id, inscricao);
    avisarQuemEstaPerto();
    res.status(201).json({ ok: true });
  });

  app.get('/api/senhas/:id', (req, res) => {
    const senha = senhaPorId(req.params.id);
    if (!senha) return erro(res, 404, 'senha não encontrada');
    res.json(visaoSenha(senha));
  });

  // ---------------------------------------------------------------- guichês
  // Cada ação recebe (guiche, corpo) e devolve { status, corpo } ou { erro: [codigo, msg] }.
  function acaoDeGuiche(rota, executar) {
    app.post(`/api/guiches/:id/${rota}`, (req, res) => {
      const guiche = guichePorId(req.params.id);
      if (!guiche) return erro(res, 404, 'guichê não encontrado');
      const r = executar(guiche, req.body ?? {});
      if (r.erro) return erro(res, r.erro[0], r.erro[1]);
      res.json(r.corpo);
    });
  }

  // Também serve para mudar o atendente ou os serviços de um guichê já aberto.
  // `servicos` é opcional; sem ele, o guichê continua com os serviços que já tinha.
  acaoDeGuiche('abrir', (guiche, corpo) => {
    const atendente = String(corpo.atendente ?? '').trim();
    if (!atendente) return { erro: [400, 'informe o nome do atendente'] };
    if (corpo.servicos !== undefined) {
      const lista = Array.isArray(corpo.servicos) ? [...new Set(corpo.servicos)] : [];
      if (!lista.length || !lista.every(servicoPorId)) return { erro: [400, 'escolha ao menos um serviço válido'] };
      guiche.servicos = lista;
    }
    guiche.atendente = atendente;
    if (guiche.status === 'fechado') guiche.status = 'livre';
    mudou('guiche_alterado', { guiche: visaoGuiche(guiche) });
    return { corpo: visaoGuiche(guiche) };
  });

  acaoDeGuiche('fechar', (guiche) => {
    if (guiche.status === 'chamando' || guiche.status === 'atendendo') {
      return { erro: [409, 'finalize ou marque como ausente a senha atual antes de fechar'] };
    }
    guiche.status = 'fechado';
    guiche.atendente = null;
    guiche.senhaAtualId = null;
    mudou('guiche_alterado', { guiche: visaoGuiche(guiche) });
    return { corpo: visaoGuiche(guiche) };
  });

  acaoDeGuiche('chamar', (guiche) => {
    if (guiche.status === 'fechado') return { erro: [409, 'guichê fechado; abra antes de chamar'] };
    if (guiche.status !== 'livre') return { erro: [409, 'o guichê já está com uma senha; finalize ou marque ausente'] };
    const senha = escolherProxima(estado.senhas, guiche, agora());
    if (!senha) return { erro: [409, 'fila vazia'] };

    senha.status = 'chamada';
    senha.chamadaEm = agora().toISOString();
    senha.guicheId = guiche.id;
    senha.chamadas = 1;
    guiche.status = 'chamando';
    guiche.senhaAtualId = senha.id;
    registrarChamada(senha, guiche);
    mudou('senha_chamada', { senha: visaoSenha(senha), guiche: visaoGuiche(guiche) });
    return { corpo: { guiche: visaoGuiche(guiche), senha: visaoSenha(senha) } };
  });

  acaoDeGuiche('rechamar', (guiche) => {
    const senha = senhaDoGuiche(guiche);
    if (!senha || senha.status !== 'chamada') return { erro: [409, 'não há senha chamada neste guichê'] };
    if (senha.chamadas >= MAX_CHAMADAS) {
      return { erro: [409, `a senha já foi chamada ${MAX_CHAMADAS} vezes; marque como ausente`] };
    }
    senha.chamadas += 1;
    registrarChamada(senha, guiche);
    mudou('senha_chamada', { senha: visaoSenha(senha), guiche: visaoGuiche(guiche), rechamada: true });
    return { corpo: { guiche: visaoGuiche(guiche), senha: visaoSenha(senha) } };
  });

  acaoDeGuiche('iniciar', (guiche) => {
    const senha = senhaDoGuiche(guiche);
    if (!senha || senha.status !== 'chamada') return { erro: [409, 'não há senha chamada para iniciar'] };
    senha.status = 'em_atendimento';
    senha.inicioEm = agora().toISOString();
    guiche.status = 'atendendo';
    mudou('senha_iniciada', { senha: visaoSenha(senha), guiche: visaoGuiche(guiche) });
    return { corpo: { guiche: visaoGuiche(guiche), senha: visaoSenha(senha) } };
  });

  acaoDeGuiche('finalizar', (guiche) => {
    const senha = senhaDoGuiche(guiche);
    if (!senha || senha.status !== 'em_atendimento') return { erro: [409, 'não há atendimento em andamento'] };
    senha.status = 'finalizada';
    senha.fimEm = agora().toISOString();
    const duracaoMin = minutosEntre(senha.inicioEm, senha.fimEm);
    estado.mediaServico[senha.servicoId] = atualizarMedia(estado.mediaServico[senha.servicoId], duracaoMin);
    guiche.status = 'livre';
    guiche.senhaAtualId = null;
    mudou('senha_finalizada', { senha: visaoSenha(senha), guiche: visaoGuiche(guiche), duracaoMin: arred(duracaoMin) });
    return { corpo: { guiche: visaoGuiche(guiche), senha: visaoSenha(senha), duracaoMin: arred(duracaoMin) } };
  });

  acaoDeGuiche('ausente', (guiche) => {
    const senha = senhaDoGuiche(guiche);
    if (!senha || senha.status !== 'chamada') return { erro: [409, 'só uma senha chamada pode ser marcada como ausente'] };
    senha.status = 'ausente';
    guiche.status = 'livre';
    guiche.senhaAtualId = null;
    mudou('senha_ausente', { senha: visaoSenha(senha), guiche: visaoGuiche(guiche) });
    return { corpo: { guiche: visaoGuiche(guiche), senha: visaoSenha(senha) } };
  });

  app.get('/api/guiches/:id/fila', (req, res) => {
    const guiche = guichePorId(req.params.id);
    if (!guiche) return erro(res, 404, 'guichê não encontrado');
    const fila = ordenarFila(candidatasDoGuiche(estado.senhas, guiche), agora()).map(({ senha, pontuacao }) => ({
      ...senha,
      servicoNome: servicoPorId(senha.servicoId)?.nome ?? null,
      pontuacao: arred(pontuacao),
      esperaMin: arred(minutosEntre(senha.criadaEm, agora())),
    }));
    res.json(fila);
  });

  app.use('/api', (req, res) => erro(res, 404, 'rota não encontrada'));

  app.locals.barramento = barramento;
  app.locals.conferirVirada = conferirVirada;
  app.locals.calcularPontuacao = (senha) => calcularPontuacao(senha, agora());
  return app;
}
