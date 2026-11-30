import React, { useCallback, useEffect, useState } from 'react';
import Cabecalho from '../componentes/Cabecalho.jsx';
import Botao from '../componentes/Botao.jsx';
import { api, useEstadoAoVivo } from '../api.js';
import { STATUS_GUICHE, TIPO_ROTULO, duracaoCurta, minutosDesde, useRelogio } from '../util.js';

export default function Guiche({ id }) {
  const { guiches, servicos, conectado, ultimoEvento } = useEstadoAoVivo();
  const guiche = guiches.find((g) => g.id === id);
  const [fila, setFila] = useState([]);
  const [erro, setErro] = useState(null);
  const [nome, setNome] = useState('');
  const [marcados, setMarcados] = useState(null); // null = os serviços que o guichê já tem
  const [ocupado, setOcupado] = useState(false);
  const agora = useRelogio(1000);

  const carregarFila = useCallback(() => api.filaDoGuiche(id).then(setFila).catch(() => {}), [id]);
  useEffect(() => { carregarFila(); }, [carregarFila, ultimoEvento]);
  // a pontuação cresce com o tempo, então a ordem pode mudar mesmo sem evento
  useEffect(() => {
    const t = setInterval(carregarFila, 30000);
    return () => clearInterval(t);
  }, [carregarFila]);

  async function agir(acao, corpo) {
    setOcupado(true);
    setErro(null);
    try {
      await api.acaoGuiche(id, acao, corpo);
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  const nomeServico = (sid) => servicos.find((s) => s.id === sid)?.nome ?? sid;

  if (!guiche) {
    return (
      <div className="app">
        <Cabecalho titulo="Guichê" conectado={conectado} />
        <main className="conteudo"><div className="cartao apagado">{conectado ? 'Guichê não encontrado.' : 'Procurando a API…'}</div></main>
      </div>
    );
  }

  const senha = guiche.senhaAtual;
  const atende = guiche.servicos.map(nomeServico).join(', ');
  const escolhidos = marcados ?? guiche.servicos;
  const alternar = (sid) => setMarcados(escolhidos.includes(sid) ? escolhidos.filter((x) => x !== sid) : [...escolhidos, sid]);
  // senhas esperando em serviços que este guichê não atende (e quem atende, se houver)
  const deOutros = servicos
    .filter((s) => s.aguardando > 0 && !guiche.servicos.includes(s.id))
    .map((s) => ({
      ...s,
      quemAtende: guiches.filter((g) => g.id !== guiche.id && g.status !== 'fechado' && g.servicos.includes(s.id)).map((g) => g.nome),
    }));

  let principal;
  if (guiche.status === 'fechado') {
    principal = (
      <div className="cartao" style={{ maxWidth: 420 }}>
        <h2 style={{ marginBottom: 6 }}>Guichê fechado</h2>
        <p className="apagado" style={{ marginTop: 0 }}>Diga quem está atendendo e quais serviços este guichê vai atender.</p>
        <form onSubmit={(e) => { e.preventDefault(); agir('abrir', { atendente: nome, servicos: escolhidos }); }} className="campo">
          <label htmlFor="atendente">Seu nome</label>
          <input id="atendente" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="ex.: Marina" autoComplete="off" />
          <div className="rotulo" style={{ marginTop: 6 }}>Serviços</div>
          <div className="opcoes">
            {servicos.map((s) => (
              <button type="button" key={s.id} aria-pressed={escolhidos.includes(s.id)}
                className={`opcao ${escolhidos.includes(s.id) ? 'ativa' : ''}`} onClick={() => alternar(s.id)}>
                <span className="letra">{escolhidos.includes(s.id) ? '✓' : s.letra}</span>
                <span><b>{s.nome}</b><small>{s.aguardando} na fila</small></span>
              </button>
            ))}
          </div>
          <Botao grande type="submit" disabled={!nome.trim() || !escolhidos.length || ocupado}>Abrir guichê</Botao>
        </form>
      </div>
    );
  } else {
    const desde = senha ? (senha.status === 'em_atendimento' ? senha.inicioEm : senha.chamadaEm) : null;
    principal = (
      <div className="guiche-grade">
        <section className="cartao">
          {senha ? (
            <div className="senha-atual">
              <div className="rotulo">{senha.status === 'em_atendimento' ? 'Em atendimento' : 'Senha chamada'}</div>
              <div className="codigo-grande">{senha.codigo}</div>
              <div>
                <span className={`etiqueta ${senha.tipo}`}>{TIPO_ROTULO[senha.tipo]}</span>
                {' '}<span className="apagado">{nomeServico(senha.servicoId)}</span>
                {senha.chamadas > 1 && <span className="apagado"> · chamada {senha.chamadas}×</span>}
              </div>
              <div className="cronometro" style={{ marginTop: 10 }}>{duracaoCurta(minutosDesde(desde, agora))}</div>
              <div className="pequeno apagado">{senha.status === 'em_atendimento' ? 'desde o início do atendimento' : 'desde a chamada'}</div>
            </div>
          ) : (
            <div className="senha-atual vazia">
              <div className="rotulo">Nenhuma senha no guichê</div>
              <p>{fila.length ? `${fila.length} na fila para você.` : `Nenhuma senha de ${atende} esperando.`}</p>
            </div>
          )}
          <div className="acoes-guiche">
            {guiche.status === 'livre' && (
              <Botao grande disabled={ocupado} onClick={() => agir('chamar')}>Chamar próxima</Botao>
            )}
            {guiche.status === 'chamando' && (
              <>
                <Botao grande variante="ok" disabled={ocupado} onClick={() => agir('iniciar')}>Iniciar atendimento</Botao>
                <div className="linha-botoes">
                  <Botao variante="secundario" disabled={ocupado} onClick={() => agir('rechamar')}>Rechamar</Botao>
                  <Botao variante="perigo" disabled={ocupado} onClick={() => agir('ausente')}>Ausente</Botao>
                </div>
              </>
            )}
            {guiche.status === 'atendendo' && (
              <Botao grande variante="ok" disabled={ocupado} onClick={() => agir('finalizar')}>Finalizar atendimento</Botao>
            )}
          </div>
        </section>
        <aside className="cartao">
          <div className="rotulo" style={{ marginBottom: 6 }}>Próximas na fila</div>
          {fila.length === 0 && <div className="apagado">Fila vazia</div>}
          {fila.map((s) => (
            <div className="fila-item" key={s.id}>
              <span className="cod">{s.codigo}</span>
              <span>
                <span className={`etiqueta ${s.tipo}`}>{TIPO_ROTULO[s.tipo]}</span>
                {' '}<span className="pequeno apagado">{nomeServico(s.servicoId)} · esperando {s.esperaMin} min</span>
              </span>
              <span className="pont"><b>{s.pontuacao}</b><small>pontos</small></span>
            </div>
          ))}
        </aside>
      </div>
    );
  }

  return (
    <div className="app">
      <Cabecalho titulo={guiche.nome} subtitulo={`atende ${atende}`} conectado={conectado}
        acoes={<span className={`etiqueta ${guiche.status}`}>{STATUS_GUICHE[guiche.status]}</span>} />
      <main className="conteudo">
        {erro && <div className="faixa erro">{erro === 'fila vazia' ? `Fila vazia para ${atende}.` : erro}</div>}
        {guiche.status !== 'fechado' && deOutros.map((s) => (
          <div className="faixa aviso faixa-acao" key={s.id}>
            <span>
              {s.aguardando} {s.aguardando === 1 ? 'senha' : 'senhas'} de {s.nome} esperando, mas este guichê só atende {atende}.
              {' '}{s.quemAtende.length ? `Quem chama é o ${s.quemAtende.join(' ou ')}.` : 'Nenhum guichê aberto atende esse serviço.'}
            </span>
            <Botao variante="secundario" disabled={ocupado}
              onClick={() => agir('abrir', { atendente: guiche.atendente, servicos: [...guiche.servicos, s.id] })}>
              Atender {s.nome} aqui também
            </Botao>
          </div>
        ))}
        {principal}
        {guiche.status !== 'fechado' && (
          <div className="guiche-rodape">
            <span className="apagado">Atendente: <b>{guiche.atendente}</b></span>
            <Botao variante="secundario" disabled={ocupado || !!senha} onClick={() => agir('fechar')}
              title={senha ? 'Finalize ou marque ausente antes de fechar' : undefined}>Fechar guichê</Botao>
          </div>
        )}
      </main>
    </div>
  );
}
