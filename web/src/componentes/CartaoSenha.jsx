import React from 'react';

export default function CartaoSenha({ rotulo = 'Sua senha', codigo, detalhe, children }) {
  return (
    <div className="cartao cartao-senha">
      <div className="rotulo">{rotulo}</div>
      <div className="codigo-grande">{codigo}</div>
      {detalhe && <div className="apagado pequeno">{detalhe}</div>}
      {children}
    </div>
  );
}
