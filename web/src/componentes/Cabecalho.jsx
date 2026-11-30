import React from 'react';
import SeletorTema from './SeletorTema.jsx';
import { formatarHora, useRelogio } from '../util.js';

export default function Cabecalho({ titulo, subtitulo, voltar = true, conectado, acoes }) {
  const agora = useRelogio(1000);
  return (
    <header className="cabecalho">
      <div className="cabecalho-esq">
        {voltar && <a className="link-voltar" href="#/" aria-label="Voltar ao início">←</a>}
        <span className="marca">FilaZero</span>
        {titulo && <span className="cabecalho-titulo">{titulo}</span>}
        {subtitulo && <span className="cabecalho-sub">{subtitulo}</span>}
      </div>
      <div className="cabecalho-dir">
        {acoes}
        {conectado !== undefined && (
          <span className={`conexao ${conectado ? '' : 'fora'}`} title={conectado ? 'Conectado à API' : 'Sem conexão; tentando de novo'} />
        )}
        <span className="relogio">{formatarHora(new Date(agora).toISOString())}</span>
        <SeletorTema />
      </div>
    </header>
  );
}
