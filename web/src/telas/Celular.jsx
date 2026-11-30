import React, { useCallback, useEffect, useRef, useState } from 'react';
import Cabecalho from '../componentes/Cabecalho.jsx';
import Botao from '../componentes/Botao.jsx';
import CartaoSenha from '../componentes/CartaoSenha.jsx';
import { api, useEstadoAoVivo } from '../api.js';
import { formatarHora, ordinal } from '../util.js';
import { ativarPush, ehIphone, instalado, pedirPermissao, permissaoAtual, testarPush } from '../notificacoes.js';

const CHAVE = 'filazero.senha';

// ?senha=<id> na URL abre direto uma senha (serve para o totem imprimir um QR dela)
const lerSenhaSalva = () => {
  const daUrl = new URLSearchParams(location.search).get('senha');
  try {
    if (daUrl) localStorage.setItem(CHAVE, daUrl);
    return daUrl || localStorage.getItem(CHAVE);
  } catch {
    return daUrl;
  }
};

export default function Celular() {
  const { servicos, guiches, conectado, ultimoEvento } = useEstadoAoVivo();
  const [senhaId, setSenhaId] = useState(lerSenhaSalva);
  const [senha, setSenha] = useState(null);
  const [servicoId, setServicoId] = useState(null);
  const [tipo, setTipo] = useState('normal');
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const avisou = useRef({ perto: false, chamada: false });
  const [push, setPush] = useState(permissaoAtual);   // 'ativo', 'default', 'denied', 'sem-suporte', 'erro'
  const [erroPush, setErroPush] = useState(null);

  async function ligarPush(id) {
    try {
      setPush(await ativarPush(id));
      setErroPush(null);
    } catch (e) {
      setPush('erro');
      setErroPush(e.message);
    }
  }

  // Com permissão já dada, inscreve sozinho ao abrir e a cada reconexão
  // (se a API reiniciou, ela esqueceu as inscrições).
  useEffect(() => {
    if (senhaId && conectado && permissaoAtual() === 'granted') ligarPush(senhaId);
  }, [senhaId, conectado]);

  function avisarComNotificacao() {
    pedirPermissao().then(() => ligarPush(senhaId));
  }

  function esquecer() {
    try { localStorage.removeItem(CHAVE); } catch { /* sem localStorage */ }
    setSenhaId(null);
    setSenha(null);
    avisou.current = { perto: false, chamada: false };
  }

  const recarregar = useCallback(async () => {
    if (!senhaId) return;
    try {
      setSenha(await api.senha(senhaId));
      setErro(null);
    } catch (e) {
      // senha de outro dia (a API zerou) ou API fora do ar
      if (/não encontrada/.test(e.message)) esquecer();
      else setErro('Sem conexão com a API. Tentando de novo…');
    }
  }, [senhaId]);

  useEffect(() => { recarregar(); }, [recarregar, ultimoEvento]);
  useEffect(() => {
    const t = setInterval(recarregar, 15000);
    return () => clearInterval(t);
  }, [recarregar]);

  // vibra uma vez quando chega perto e outra quando é chamada
  useEffect(() => {
    if (!senha) return;
    if (senha.status === 'aguardando' && senha.posicao <= 2 && senha.guichesAbertos > 0 && !avisou.current.perto) {
      avisou.current.perto = true;
      navigator.vibrate?.([200, 100, 200]);
    }
    if (senha.status === 'chamada' && !avisou.current.chamada) {
      avisou.current.chamada = true;
      navigator.vibrate?.([400, 150, 400, 150, 400]);
    }
  }, [senha]);

  async function pegarSenha() {
    if (!servicoId) return;
    const permissao = pedirPermissao();   // no clique, antes de qualquer await
    setEnviando(true);
    setErro(null);
    try {
      const nova = await api.emitirSenha(servicoId, tipo, 'celular');
      try { localStorage.setItem(CHAVE, nova.id); } catch { /* fica só na memória */ }
      avisou.current = { perto: false, chamada: false };
      setSenhaId(nova.id);
      setSenha(nova);
      permissao.then(() => ligarPush(nova.id));
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  const servicoDaSenha = senha && servicos.find((s) => s.id === senha.servicoId);
  const guichesDaSenha = senha
    ? guiches.filter((g) => g.status !== 'fechado' && g.servicos.includes(senha.servicoId)).map((g) => g.nome)
    : [];
  const totalNaFila = servicoDaSenha?.aguardando ?? 0;
  const progresso = senha?.posicao && totalNaFila ? Math.max(8, ((totalNaFila - senha.posicao + 1) / totalNaFila) * 100) : 100;

  let corpo;
  if (!senhaId) {
    corpo = (
      <div className="celular-form">
        <h1 style={{ fontSize: '1.5rem' }}>Tirar senha</h1>
        <div className="rotulo">Serviço</div>
        <div className="opcoes">
          {servicos.map((s) => (
            <button type="button" key={s.id} className={`opcao ${servicoId === s.id ? 'ativa' : ''}`} onClick={() => setServicoId(s.id)}>
              <span className="letra">{s.letra}</span>
              <span><b>{s.nome}</b><small>{s.aguardando} na fila · ~{s.mediaMin} min por atendimento</small></span>
            </button>
          ))}
          {!servicos.length && <div className="apagado">Carregando os serviços…</div>}
        </div>
        <div className="rotulo">Tipo</div>
        <div className="opcoes">
          <button type="button" className={`opcao ${tipo === 'normal' ? 'ativa' : ''}`} onClick={() => setTipo('normal')}>
            <span className="letra">N</span><span><b>Normal</b><small>Por ordem de chegada</small></span>
          </button>
          <button type="button" className={`opcao ${tipo === 'prioritaria' ? 'ativa' : ''}`} onClick={() => setTipo('prioritaria')}>
            <span className="letra">P</span><span><b>Prioritária</b><small>Idosos, gestantes, pessoas com deficiência e com criança de colo</small></span>
          </button>
        </div>
        <Botao grande largo disabled={!servicoId || enviando} onClick={pegarSenha}>Pegar minha senha</Botao>
      </div>
    );
  } else if (!senha) {
    corpo = <div className="cartao apagado">Carregando sua senha…</div>;
  } else if (senha.status === 'aguardando') {
    const perto = senha.posicao <= 2 && senha.guichesAbertos > 0;
    corpo = (
      <>
        <CartaoSenha codigo={senha.codigo} detalhe={`${senha.servicoNome} · tirada às ${formatarHora(senha.criadaEm)}`} />
        <div className="celular-stats">
          <div className="cartao"><b>{ordinal(senha.posicao)}</b><span className="rotulo">na fila</span></div>
          <div className="cartao"><b>~{senha.previsaoMin} min</b><span className="rotulo">previsão</span></div>
        </div>
        <div className="barra"><i style={{ width: `${progresso}%` }} /></div>
        {perto
          ? <div className="faixa aviso">Prepare-se: você é o próximo. Fique perto do guichê.</div>
          : <p className="apagado pequeno" style={{ margin: 0 }}>Avisamos quando faltarem 2 pessoas. Pode esperar fora da sala; a tela atualiza sozinha.</p>}
        {guichesDaSenha.length > 0 && (
          <p className="pequeno" style={{ margin: 0 }}>Sua senha é chamada no <b>{guichesDaSenha.join(' ou ')}</b>.</p>
        )}
        {senha.aviso && <div className="faixa aviso">{senha.aviso}</div>}
        <AvisoPush estado={push} erro={erroPush} aoAtivar={avisarComNotificacao} />
        <div className="linha-botoes">
          <Botao variante="secundario" onClick={recarregar}>Atualizar</Botao>
          <Botao variante="secundario" onClick={esquecer}>Desistir da senha</Botao>
        </div>
      </>
    );
  } else if (senha.status === 'chamada') {
    corpo = (
      <>
        <div className="celular-chamada">
          <div className="rotulo">Sua vez!</div>
          <div className="codigo-grande">{senha.codigo}</div>
          <div className="rotulo" style={{ marginTop: 14 }}>Vá ao</div>
          <div className="guiche-grande">{senha.guicheNome}</div>
        </div>
        <p className="apagado pequeno" style={{ margin: 0 }}>
          {senha.chamadas > 1 ? `Chamada ${senha.chamadas}ª vez. ` : ''}Se ninguém aparecer, a senha pode ser marcada como ausente.
        </p>
      </>
    );
  } else if (senha.status === 'em_atendimento') {
    corpo = <CartaoSenha rotulo={`Em atendimento no ${senha.guicheNome}`} codigo={senha.codigo} detalhe={`${senha.servicoNome} · iniciado às ${formatarHora(senha.inicioEm)}`} />;
  } else {
    const finalizada = senha.status === 'finalizada';
    corpo = (
      <>
        <CartaoSenha rotulo={finalizada ? 'Atendimento concluído' : 'Senha marcada como ausente'} codigo={senha.codigo}
          detalhe={finalizada ? 'Obrigado por usar o FilaZero.' : `Chamada ${senha.chamadas} vez(es) sem resposta no ${senha.guicheNome}.`} />
        <Botao grande largo onClick={esquecer}>Tirar outra senha</Botao>
      </>
    );
  }

  return (
    <div className="app">
      <Cabecalho titulo="Celular" conectado={conectado} />
      <main className="conteudo estreito celular">
        {erro && <div className="faixa erro" style={{ margin: 0 }}>{erro}</div>}
        {corpo}
      </main>
    </div>
  );
}

function AvisoPush({ estado, erro, aoAtivar }) {
  const [teste, setTeste] = useState(null);
  async function testar() {
    setTeste('Enviando…');
    try {
      await testarPush();
      setTeste('Enviada. Se não apareceu, confira as notificações do Chrome nas configurações do celular.');
    } catch (e) {
      setTeste(`Não foi: ${e.message}`);
    }
  }
  if (estado === 'ativo') {
    return (
      <>
        <div className="faixa ok faixa-acao">
          <span>Notificação ligada: avisamos mesmo com o navegador fechado.</span>
          <Botao variante="secundario" onClick={testar}>Testar</Botao>
        </div>
        {teste && <p className="apagado pequeno" style={{ margin: 0 }}>{teste}</p>}
      </>
    );
  }
  if (estado === 'default' || estado === 'granted') {
    return <Botao largo variante="secundario" onClick={aoAtivar}>Avisar por notificação, mesmo com o navegador fechado</Botao>;
  }
  if (estado === 'denied') {
    return <p className="apagado pequeno" style={{ margin: 0 }}>Notificações bloqueadas neste navegador. Libere nas configurações do site para receber o aviso com a página fechada.</p>;
  }
  if (estado === 'sem-suporte' && ehIphone() && !instalado()) {
    return <p className="apagado pequeno" style={{ margin: 0 }}>No iPhone, toque em Compartilhar e em “Adicionar à Tela de Início”. Abrindo o FilaZero por lá, dá para receber o aviso com o app fechado.</p>;
  }
  if (estado === 'erro') {
    return (
      <>
        <p className="apagado pequeno" style={{ margin: 0 }}>Não consegui ligar a notificação ({erro}). Deixe esta página aberta para ver a sua vez.</p>
        <Botao largo variante="secundario" onClick={aoAtivar}>Tentar ligar a notificação de novo</Botao>
      </>
    );
  }
  if (estado === 'sem-suporte') {
    return <p className="apagado pequeno" style={{ margin: 0 }}>Este navegador não aceita notificação. Abra o link no Chrome, e não pelo leitor de QR code, para ser avisado com a página fechada.</p>;
  }
  return null;
}
