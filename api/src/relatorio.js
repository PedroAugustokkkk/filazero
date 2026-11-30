import { LIMITE_ESPERA_MIN } from './config.js';
import { minutosEntre } from './fila.js';

const media = (valores) => (valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : 0);
const arredondar = (n) => Math.round(n * 10) / 10;

const esperaDe = (s) => minutosEntre(s.criadaEm, s.chamadaEm);
const duracaoDe = (s) => minutosEntre(s.inicioEm, s.fimEm);

export function montarRelatorio(estado, agora) {
  const { senhas } = estado;
  const chamadas = senhas.filter((s) => s.chamadaEm);
  const finalizadas = senhas.filter((s) => s.status === 'finalizada');

  const totais = {
    emitidas: senhas.length,
    finalizadas: finalizadas.length,
    ausentes: senhas.filter((s) => s.status === 'ausente').length,
    aguardando: senhas.filter((s) => s.status === 'aguardando').length,
    // quem já foi chamado está no guichê, com ou sem o atendimento iniciado
    emAtendimento: senhas.filter((s) => s.status === 'chamada' || s.status === 'em_atendimento').length,
  };

  const porServico = estado.servicos.map((serv) => {
    const minhas = senhas.filter((s) => s.servicoId === serv.id);
    const aguardando = minhas.filter((s) => s.status === 'aguardando');
    return {
      servicoId: serv.id,
      nome: serv.nome,
      emitidas: minhas.length,
      finalizadas: minhas.filter((s) => s.status === 'finalizada').length,
      aguardando: aguardando.length,
      esperaMediaMin: arredondar(media(minhas.filter((s) => s.chamadaEm).map(esperaDe))),
      atendimentoMedioMin: arredondar(media(minhas.filter((s) => s.status === 'finalizada').map(duracaoDe))),
      maiorEsperaAtualMin: arredondar(Math.max(0, ...aguardando.map((s) => minutosEntre(s.criadaEm, agora)))),
    };
  });

  const porGuiche = estado.guiches.map((g) => {
    const feitas = finalizadas.filter((s) => s.guicheId === g.id);
    return {
      guicheId: g.id,
      nome: g.nome,
      atendente: g.atendente,
      finalizadas: feitas.length,
      atendimentoMedioMin: arredondar(media(feitas.map(duracaoDe))),
    };
  });

  const porTipo = {};
  for (const tipo of ['normal', 'prioritaria']) {
    const minhas = senhas.filter((s) => s.tipo === tipo);
    porTipo[tipo] = {
      emitidas: minhas.length,
      esperaMediaMin: arredondar(media(minhas.filter((s) => s.chamadaEm).map(esperaDe))),
    };
  }

  const alertas = porServico
    .filter((p) => p.maiorEsperaAtualMin > LIMITE_ESPERA_MIN)
    .map((p) => ({
      servicoId: p.servicoId,
      servicoNome: p.nome,
      esperandoHa: p.maiorEsperaAtualMin,
      sugestao: `Abra outro guichê para ${p.nome}`,
    }));

  return {
    dia: estado.dia,
    geradoEm: new Date(agora).toISOString(),
    limiteEsperaMin: LIMITE_ESPERA_MIN,
    totais,
    porServico,
    porGuiche,
    porTipo,
    alertas,
  };
}
