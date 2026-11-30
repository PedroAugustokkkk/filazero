import React, { useState } from 'react';
import { TEMAS, aplicarTema, lerTema } from '../temas.js';

export default function SeletorTema() {
  const [aberto, setAberto] = useState(false);
  const [atual, setAtual] = useState(lerTema);

  function escolher(id) {
    aplicarTema(id);
    setAtual(id);
    setAberto(false);
  }

  return (
    <div className="seletor-tema">
      <button type="button" onClick={() => setAberto((a) => !a)} aria-label="Trocar tema" title="Trocar tema">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3a9 9 0 0 0 0 18c1.2 0 2-.9 2-2 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.2 0-1.1.9-2 2-2h2.2A4.3 4.3 0 0 0 21 10.2C21 6.2 17 3 12 3z" />
          <circle cx="7.5" cy="11.5" r="1.2" fill="currentColor" /><circle cx="10.5" cy="7.5" r="1.2" fill="currentColor" /><circle cx="15" cy="7.5" r="1.2" fill="currentColor" />
        </svg>
      </button>
      {aberto && (
        <>
          <div className="seletor-fundo" onClick={() => setAberto(false)} />
          <div className="seletor-lista" role="menu">
            {TEMAS.map((t) => (
              <button key={t.id} type="button" className={t.id === atual ? 'ativo' : ''} onClick={() => escolher(t.id)} role="menuitem">
                <span className="amostra">{t.amostra.map((c) => <i key={c} style={{ background: c }} />)}</span>
                {t.nome}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
