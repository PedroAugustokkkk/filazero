import { useEffect, useState } from 'react';

// Rotas por hash: #/totem, #/guiche/g2 ... Sem biblioteca, é só ouvir o hashchange.
function lerHash() {
  const caminho = location.hash.replace(/^#/, '') || '/';
  const partes = caminho.split('/').filter(Boolean);
  return { caminho, tela: partes[0] || 'inicio', parametro: partes[1] || null };
}

export function useRotaHash() {
  const [rota, setRota] = useState(lerHash);
  useEffect(() => {
    const aoMudar = () => setRota(lerHash());
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);
  return rota;
}

export function irPara(caminho) {
  location.hash = caminho;
}
