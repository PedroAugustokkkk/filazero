import React, { useEffect, useState } from 'react';
import Cabecalho from '../componentes/Cabecalho.jsx';
import Botao from '../componentes/Botao.jsx';
import { api } from '../api.js';
import { ordinal } from '../util.js';

const SEGUNDOS_NA_TELA = 6;

export default function Totem() {
  const [servicos, setServicos] = useState([]);
  const [servico, setServico] = useState(null);
  const [senha, setSenha] = useState(null);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api.servicos().then(setServicos).catch(() => setErro('Não consegui falar com a API. Confira se ela está no ar.'));
  }, []);

  // depois de mostrar a senha, volta sozinho para o primeiro passo
  useEffect(() => {
    if (!senha) return undefined;
    const t = setTimeout(() => { setSenha(null); setServico(null); }, SEGUNDOS_NA_TELA * 1000);
    return () => clearTimeout(t);
  }, [senha]);

  async function emitir(tipo) {
    setEnviando(true);
    setErro(null);
    try {
      setSenha(await api.emitirSenha(servico.id, tipo, 'totem'));
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  let corpo;
  if (senha) {
    corpo = (
      <div className="totem-senha">
        <div className="rotulo">Sua senha</div>
        <div className="codigo-grande">{senha.codigo}</div>
        <div className="detalhe">
          {senha.servicoNome} · você é o <b>{ordinal(senha.posicao)}</b> da fila · previsão de <b>~{senha.previsaoMin} min</b>
        </div>
        <div className="apagado">Guarde o número e acompanhe no painel.</div>
        <div className="totem-barra"><i /></div>
      </div>
    );
  } else if (!servico) {
    corpo = (
      <>
        <h1 className="totem-pergunta">O que você precisa hoje?</h1>
        <div className="totem-opcoes">
          {servicos.map((s) => (
            <button type="button" className="totem-opcao" key={s.id} onClick={() => setServico(s)}>
              <span className="letra">{s.letra}</span>
              <span className="nome">{s.nome}</span>
              <span className="legenda">{s.aguardando} na fila · ~{s.mediaMin} min por atendimento</span>
            </button>
          ))}
        </div>
      </>
    );
  } else {
    corpo = (
      <>
        <h1 className="totem-pergunta">{servico.nome}: qual o tipo de atendimento?</h1>
        <div className="totem-opcoes">
          <button type="button" className="totem-opcao" disabled={enviando} onClick={() => emitir('normal')}>
            <span className="letra">N</span>
            <span className="nome">Normal</span>
            <span className="legenda">Atendimento por ordem de chegada</span>
          </button>
          <button type="button" className="totem-opcao" disabled={enviando} onClick={() => emitir('prioritaria')}>
            <span className="letra">P</span>
            <span className="nome">Prioritária</span>
            <span className="legenda">Idosos, gestantes, pessoas com deficiência e pessoas com criança de colo (Lei 10.048)</span>
          </button>
        </div>
        <Botao variante="secundario" onClick={() => setServico(null)}>← voltar</Botao>
      </>
    );
  }

  return (
    <div className="app totem">
      <Cabecalho titulo="Totem" />
      <main className="totem-corpo">
        {erro && <div className="faixa erro">{erro}</div>}
        {corpo}
      </main>
    </div>
  );
}
