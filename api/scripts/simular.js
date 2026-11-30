// Simula uma manhã de atendimento e compara quatro regras de chamada.
// Uso: node scripts/simular.js            (resultado em texto, pronto para o relatório)
//      node scripts/simular.js --semente 7
import { calcularPontuacao } from '../src/fila.js';

// gerador pseudoaleatório com semente, para o resultado ser sempre o mesmo
function criarSorteio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE = new Date('2026-11-30T08:00:00');
const iso = (min) => new Date(BASE.getTime() + min * 60000).toISOString();

// Gera as chegadas de uma manhã: a cada ~intervalo minutos chega alguém; parte é prioritária.
function gerarChegadas(sorteio, { duracaoMin, intervaloMedio, fracaoPrioritaria, atendimentoMin, atendimentoMax }) {
  const senhas = [];
  let t = 0, n = 0;
  while (t < duracaoMin) {
    t += sorteio() * intervaloMedio * 2;                 // média = intervaloMedio
    const tipo = sorteio() < fracaoPrioritaria ? 'prioritaria' : 'normal';
    const duracao = atendimentoMin + sorteio() * (atendimentoMax - atendimentoMin);
    senhas.push({ id: n++, tipo, chegadaMin: t, criadaEm: iso(t), duracao, status: 'aguardando' });
  }
  return senhas;
}

const regras = {
  'ordem de chegada (FIFO)': (fila) => fila.slice().sort((a, b) => a.chegadaMin - b.chegadaMin)[0],
  'prioritária sempre primeiro': (fila) => fila.slice().sort((a, b) =>
    (a.tipo === b.tipo ? a.chegadaMin - b.chegadaMin : a.tipo === 'prioritaria' ? -1 : 1))[0],
  'alternância 2 prioritárias : 1 normal': (fila, ctx) => {
    const prior = fila.filter((s) => s.tipo === 'prioritaria').sort((a, b) => a.chegadaMin - b.chegadaMin);
    const norm = fila.filter((s) => s.tipo === 'normal').sort((a, b) => a.chegadaMin - b.chegadaMin);
    const vezDaNormal = ctx.seguidas >= 2;
    const escolhida = (vezDaNormal && norm[0]) || prior[0] || norm[0];
    ctx.seguidas = escolhida.tipo === 'prioritaria' ? ctx.seguidas + 1 : 0;
    return escolhida;
  },
  'envelhecimento (FilaZero)': (fila, ctx) => fila.slice().sort((a, b) =>
    calcularPontuacao(b, ctx.agora) - calcularPontuacao(a, ctx.agora) || a.chegadaMin - b.chegadaMin)[0],
};

// Simulação por passos de 0,1 min: guichê livre chama a próxima pela regra e fica ocupado pelo tempo do atendimento.
function simular(chegadas, regra, guiches) {
  const senhas = chegadas.map((s) => ({ ...s }));
  const livresEm = Array(guiches).fill(0);
  const ctx = { seguidas: 0, agora: iso(0) };
  const fim = Math.max(...senhas.map((s) => s.chegadaMin)) + 120;
  for (let t = 0; t < fim; t += 0.1) {
    ctx.agora = iso(t);
    for (let g = 0; g < guiches; g++) {
      if (livresEm[g] > t) continue;
      const fila = senhas.filter((s) => s.status === 'aguardando' && s.chegadaMin <= t);
      if (!fila.length) continue;
      const escolhida = regra(fila, ctx);
      escolhida.status = 'chamada';
      escolhida.espera = t - escolhida.chegadaMin;
      livresEm[g] = t + escolhida.duracao;
    }
    if (senhas.every((s) => s.status !== 'aguardando')) break;
  }
  return senhas;
}

function resumo(senhas) {
  const por = (tipo) => senhas.filter((s) => s.tipo === tipo);
  const media = (xs) => (xs.length ? xs.reduce((a, s) => a + s.espera, 0) / xs.length : 0);
  const maior = (xs) => (xs.length ? Math.max(...xs.map((s) => s.espera)) : 0);
  const acima20 = (xs) => (xs.length ? (100 * xs.filter((s) => s.espera > 20).length) / xs.length : 0);
  const n = por('normal'), p = por('prioritaria');
  return {
    esperaMediaNormal: media(n), esperaMediaPrior: media(p), esperaMediaGeral: media(senhas),
    maiorEsperaNormal: maior(n), maiorEsperaPrior: maior(p),
    normaisAcima20: acima20(n), priorAcima20: acima20(p),
  };
}

const f1 = (x) => x.toFixed(1).padStart(6);
const f0 = (x) => x.toFixed(0).padStart(4) + '%';

function rodarCenario(nome, cfg, semente) {
  const sorteio = criarSorteio(semente);
  const chegadas = gerarChegadas(sorteio, cfg);
  const nP = chegadas.filter((s) => s.tipo === 'prioritaria').length;
  console.log(`\n== ${nome} ==`);
  console.log(`${chegadas.length} senhas em ${cfg.duracaoMin} min (${nP} prioritárias), ${cfg.guiches} guichês, atendimento de ${cfg.atendimentoMin} a ${cfg.atendimentoMax} min, semente ${semente}`);
  console.log('');
  console.log('regra                                  | espera média (min)        | maior espera (min)  | acima de 20 min');
  console.log('                                       | normal  prior.  geral     | normal   prior.     | normal  prior.');
  console.log('---------------------------------------|---------------------------|---------------------|----------------');
  for (const [rotulo, regra] of Object.entries(regras)) {
    const r = resumo(simular(chegadas, regra, cfg.guiches));
    console.log(`${rotulo.padEnd(39)}| ${f1(r.esperaMediaNormal)}  ${f1(r.esperaMediaPrior)}  ${f1(r.esperaMediaGeral)}   | ${f1(r.maiorEsperaNormal)}   ${f1(r.maiorEsperaPrior)}    | ${f0(r.normaisAcima20)}   ${f0(r.priorAcima20)}`);
  }
}

const semente = Number(process.argv[process.argv.indexOf('--semente') + 1]) || 2026;
console.log('Simulação de uma manhã de atendimento: mesmas chegadas, quatro regras de chamada.');
console.log('Bônus de prioridade da regra do FilaZero: 15 min.');
rodarCenario('Cenário A: dia normal (30% prioritárias)', { duracaoMin: 180, intervaloMedio: 1.6, fracaoPrioritaria: 0.3, atendimentoMin: 3, atendimentoMax: 7, guiches: 3 }, semente);
rodarCenario('Cenário B: dia pesado (50% prioritárias, guichês não dão conta)', { duracaoMin: 180, intervaloMedio: 1.4, fracaoPrioritaria: 0.5, atendimentoMin: 3, atendimentoMax: 7, guiches: 3 }, semente);
