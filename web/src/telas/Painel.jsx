import React, { useEffect, useState } from 'react';
import Cabecalho from '../componentes/Cabecalho.jsx';
import Botao from '../componentes/Botao.jsx';
import { useEstadoAoVivo } from '../api.js';
import { ativarSom, falarChamada } from '../voz.js';

const numeroDoGuiche = (nome) => (nome ?? '').replace(/\D/g, '') || nome;

export default function Painel() {
  const { painel, conectado, ultimoEvento } = useEstadoAoVivo();
  const [som, setSom] = useState(false);
  const [piscando, setPiscando] = useState(false);

  useEffect(() => {
    if (ultimoEvento?.nome !== 'senha_chamada') return undefined;
    const { senha } = ultimoEvento.dados;
    setPiscando(true);
    falarChamada(senha.codigo, senha.guicheNome);
    const t = setTimeout(() => setPiscando(false), 1900);
    return () => clearTimeout(t);
  }, [ultimoEvento]);

  function ligarSom() {
    ativarSom();
    setSom(true);
  }

  const atual = painel?.atual ?? null;
  const historico = painel?.historico ?? [];
  const porServico = painel?.aguardandoPorServico ?? [];

  const botaoSom = som
    ? <span className="pequeno apagado botao-som" title="Som ligado">🔊</span>
    : <Botao variante="secundario" className="botao-som" onClick={ligarSom}>🔈 Ativar som</Botao>;

  return (
    <div className="app painel">
      <Cabecalho titulo="Painel de chamadas" conectado={conectado} acoes={botaoSom} />
      <main className="painel-corpo">
        {atual ? (
          <section className={`cartao chamada-atual ${piscando ? 'piscando' : ''}`} aria-live="polite">
            <div>
              <div className="rotulo">Senha</div>
              <div className="codigo-grande">{atual.codigo}</div>
              <div className="servico">{atual.servicoNome}{atual.chamadas > 1 ? ` · ${atual.chamadas}ª chamada` : ''}</div>
            </div>
            <div>
              <div className="rotulo" style={{ textAlign: 'right' }}>Guichê</div>
              <div className="guiche-grande">{numeroDoGuiche(atual.guicheNome)}</div>
            </div>
          </section>
        ) : (
          <section className="cartao chamada-atual vazia">
            {historico.length ? 'Aguardando a próxima chamada' : 'Aguardando a primeira chamada do dia'}
          </section>
        )}
        <aside className="cartao historico">
          <div className="rotulo">Últimas chamadas</div>
          {historico.length === 0 && <div className="apagado">Nenhuma ainda</div>}
          {historico.map((c, i) => (
            <div className="linha" key={`${c.senhaId}-${c.horario}-${i}`}>
              <b>{c.codigo}</b>
              <span>{c.guicheNome}</span>
            </div>
          ))}
        </aside>
      </main>
      <footer className="painel-rodape">
        {porServico.map((s) => (
          <span key={s.servicoId}>{s.nome} <b>{s.aguardando}</b> aguardando</span>
        ))}
      </footer>
    </div>
  );
}
