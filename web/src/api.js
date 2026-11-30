import { useEffect, useState } from 'react';

// Sem variável de ambiente, a API é procurada no mesmo endereço do front, porta 3200.
// É isso que faz o celular na mesma rede Wi-Fi achar a API pelo IP do notebook.
export const BASE = import.meta.env.VITE_API_URL || `http://${location.hostname}:3200`;

async function pedir(rota, { method = 'GET', body } = {}) {
  const resposta = await fetch(`${BASE}${rota}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(dados.erro || `erro ${resposta.status}`);
  return dados;
}

export const api = {
  saude: () => pedir('/api/saude'),
  servicos: () => pedir('/api/servicos'),
  guiches: () => pedir('/api/guiches'),
  painel: () => pedir('/api/painel'),
  relatorio: () => pedir('/api/relatorio'),
  filaDoGuiche: (id) => pedir(`/api/guiches/${id}/fila`),
  acaoGuiche: (id, acao, corpo = {}) => pedir(`/api/guiches/${id}/${acao}`, { method: 'POST', body: corpo }),
  emitirSenha: (servicoId, tipo, origem) => pedir('/api/senhas', { method: 'POST', body: { servicoId, tipo, origem } }),
  senha: (id) => pedir(`/api/senhas/${id}`),
  chavePush: () => pedir('/api/push/chave'),
  inscreverPush: (id, inscricao) => pedir(`/api/senhas/${id}/push`, { method: 'POST', body: { inscricao } }),
  testarPush: (inscricao) => pedir('/api/push/teste', { method: 'POST', body: { inscricao } }),
  relatarPush: (relato) => pedir('/api/push/relato', { method: 'POST', body: relato }),
  reset: () => pedir('/api/reset', { method: 'POST' }),
};

const EVENTOS = ['senha_criada', 'senha_chamada', 'senha_iniciada', 'senha_finalizada', 'senha_ausente', 'guiche_alterado', 'reset'];

// Abre o SSE. O EventSource reconecta sozinho; enquanto estiver fora do ar,
// chama `aoPerderConexao` a cada 5 s para a tela se virar com polling.
export function conectarEventos({ aoConectar, aoEvento, aoPerderConexao }) {
  let polling = null;
  const fonte = new EventSource(`${BASE}/api/eventos`);

  const pararPolling = () => { if (polling) { clearInterval(polling); polling = null; } };

  fonte.addEventListener('estado', (ev) => {
    pararPolling();
    aoConectar?.(JSON.parse(ev.data));
  });
  for (const nome of EVENTOS) {
    fonte.addEventListener(nome, (ev) => aoEvento?.(nome, JSON.parse(ev.data)));
  }
  fonte.onerror = () => {
    if (polling) return;
    aoPerderConexao?.();
    polling = setInterval(() => aoPerderConexao?.(), 5000);
  };

  return () => { pararPolling(); fonte.close(); };
}

// Estado compartilhado pelas telas: painel, guichês e serviços sempre atualizados,
// mais o último evento recebido (o painel usa para piscar e falar).
export function useEstadoAoVivo() {
  const [estado, setEstado] = useState({ painel: null, guiches: [], servicos: [], conectado: false });
  const [ultimoEvento, setUltimoEvento] = useState(null);

  useEffect(() => {
    let vivo = true;

    async function recarregarTudo() {
      try {
        const [painel, guiches, servicos] = await Promise.all([api.painel(), api.guiches(), api.servicos()]);
        if (vivo) setEstado((e) => ({ ...e, painel, guiches, servicos }));
      } catch {
        // API fora do ar; o próximo ciclo tenta de novo
      }
    }

    const desligar = conectarEventos({
      aoConectar: (dados) => { if (vivo) setEstado({ ...dados, conectado: true }); },
      aoEvento: (nome, dados) => {
        if (!vivo) return;
        setEstado((e) => ({ ...e, painel: dados.painel ?? e.painel, conectado: true }));
        recarregarTudo();
        setUltimoEvento({ nome, dados, em: Date.now() });
      },
      aoPerderConexao: () => {
        if (vivo) setEstado((e) => ({ ...e, conectado: false }));
        recarregarTudo();
      },
    });

    return () => { vivo = false; desligar(); };
  }, []);

  return { ...estado, ultimoEvento };
}
