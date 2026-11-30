import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Cabecalho from '../componentes/Cabecalho.jsx';
import { api } from '../api.js';

const GUICHES_PADRAO = [
  { id: 'g1', nome: 'Guichê 1', servicos: ['caixa'] },
  { id: 'g2', nome: 'Guichê 2', servicos: ['caixa'] },
  { id: 'g3', nome: 'Guichê 3', servicos: ['atendimento', 'informacoes'] },
  { id: 'g4', nome: 'Guichê 4', servicos: ['caixa', 'atendimento', 'informacoes'] },
];
const NOME_SERVICO = { caixa: 'Caixa', atendimento: 'Atendimento', informacoes: 'Informações' };

export default function Inicio() {
  const [qr, setQr] = useState(null);
  const [guiches, setGuiches] = useState(GUICHES_PADRAO);
  const [apiOk, setApiOk] = useState(null);
  const urlCelular = `${location.origin}${location.pathname}#/celular`;

  useEffect(() => {
    QRCode.toDataURL(urlCelular, { width: 360, margin: 1 }).then(setQr).catch(() => setQr(null));
    api.guiches().then((g) => { setGuiches(g); setApiOk(true); }).catch(() => setApiOk(false));
  }, [urlCelular]);

  return (
    <div className="app">
      <Cabecalho voltar={false} subtitulo="Sistema de atendimento e senhas" conectado={apiOk ?? undefined} />
      <main className="conteudo">
        {apiOk === false && <div className="faixa erro">A API não respondeu em {`${location.hostname}:3200`}. Suba com <code>npm start</code> dentro de <code>api/</code>.</div>}
        <div className="inicio-grade">
          <section>
            <h1 style={{ fontSize: '1.6rem', marginBottom: 12 }}>Escolha a tela</h1>
            <div className="atalhos">
              <a className="atalho" href="#/totem"><b>Totem</b><span>Tirar senha na entrada</span></a>
              <a className="atalho" href="#/painel"><b>Painel</b><span>TV da sala de espera</span></a>
              {guiches.map((g) => (
                <a className="atalho" key={g.id} href={`#/guiche/${g.id}`}>
                  <b>{g.nome}</b><span>{g.servicos.map((s) => NOME_SERVICO[s] ?? s).join(', ')}</span>
                </a>
              ))}
              <a className="atalho" href="#/gestor"><b>Gestor</b><span>Filas, tempos e alertas</span></a>
              <a className="atalho" href="#/celular"><b>Celular</b><span>Senha no próprio aparelho</span></a>
            </div>
            <ol className="passos">
              <li>A pessoa tira a senha no totem ou lendo o QR code com o celular.</li>
              <li>O guichê chama a próxima senha. Prioritária passa na frente, mas quem espera muito sobe sozinho na fila.</li>
              <li>O painel mostra e fala a senha; no celular aparece a posição e a previsão de espera.</li>
              <li>O gestor acompanha as filas e recebe alerta quando alguém passa de 20 minutos esperando.</li>
            </ol>
          </section>
          <aside className="cartao qr-bloco">
            <div className="rotulo">Senha pelo celular</div>
            <p className="pequeno apagado" style={{ margin: '6px 0 12px' }}>Na mesma rede Wi-Fi, aponte a câmera para o código.</p>
            {qr ? <img src={qr} alt="QR code para tirar senha no celular" /> : <div className="apagado">Gerando o código…</div>}
            <code>{urlCelular}</code>
          </aside>
        </div>
      </main>
    </div>
  );
}
