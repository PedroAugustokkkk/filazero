import React from 'react';
import { useRotaHash } from './rota.js';
import Inicio from './telas/Inicio.jsx';
import Totem from './telas/Totem.jsx';
import Celular from './telas/Celular.jsx';
import Painel from './telas/Painel.jsx';
import Guiche from './telas/Guiche.jsx';
import Gestor from './telas/Gestor.jsx';

export default function App() {
  const rota = useRotaHash();
  switch (rota.tela) {
    case 'totem': return <Totem />;
    case 'celular': return <Celular />;
    case 'painel': return <Painel />;
    case 'guiche': return <Guiche key={rota.parametro} id={rota.parametro || 'g1'} />;
    case 'gestor': return <Gestor />;
    default: return <Inicio />;
  }
}
