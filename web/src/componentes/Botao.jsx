import React from 'react';

export default function Botao({ variante = 'primario', grande, largo, className = '', children, ...resto }) {
  const classes = ['botao', variante, grande ? 'grande' : '', largo ? 'largo' : '', className].filter(Boolean).join(' ');
  return <button type="button" className={classes} {...resto}>{children}</button>;
}
