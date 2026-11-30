import React, { useCallback, useEffect, useState } from 'react';
import Cabecalho from '../componentes/Cabecalho.jsx';
import Botao from '../componentes/Botao.jsx';
import { api, useEstadoAoVivo } from '../api.js';
import { STATUS_GUICHE } from '../util.js';

export default function Gestor() {
  const { guiches, conectado, ultimoEvento } = useEstadoAoVivo();
  const [rel, setRel] = useState(null);
  const [erro, setErro] = useState(null);
  const [abrindo, setAbrindo] = useState(null);
  const [nome, setNome] = useState('');
  const [confirmando, setConfirmando] = useState(false);

  const carregar = useCallback(() => api.relatorio().then((r) => { setRel(r); setErro(null); }).catch(() => setErro('Sem conexão com a API')), []);
  useEffect(() => { carregar(); }, [carregar, ultimoEvento]);
  useEffect(() => {
    const t = setInterval(carregar, 10000);
    return () => clearInterval(t);
  }, [carregar]);

  async function agir(fn) {
    setErro(null);
    try { await fn(); } catch (e) { setErro(e.message); }
  }

  async function abrir(id) {
    await agir(() => api.acaoGuiche(id, 'abrir', { atendente: nome }));
    setAbrindo(null);
    setNome('');
  }

  async function zerar() {
    await agir(() => api.reset());
    setConfirmando(false);
    carregar();
  }

  const t = rel?.totais;

  return (
    <div className="app">
      <Cabecalho titulo="Gestor" subtitulo={rel ? `dia ${rel.dia}` : ''} conectado={conectado} />
      <main className="conteudo">
        {erro && <div className="faixa erro">{erro}</div>}

        {rel?.alertas?.map((a) => (
          <div className="alerta" key={a.servicoId}>
            <span>{a.servicoNome}: alguém espera há {a.esperandoHa} min (limite {rel.limiteEsperaMin} min)</span>
            <b>{a.sugestao}</b>
          </div>
        ))}
        {rel && rel.alertas.length === 0 && <div className="faixa ok">Nenhuma espera acima de {rel.limiteEsperaMin} min.</div>}

        <div className="totais">
          <div className="cartao"><span className="rotulo">Emitidas</span><b>{t?.emitidas ?? '—'}</b></div>
          <div className="cartao"><span className="rotulo">Aguardando</span><b>{t?.aguardando ?? '—'}</b></div>
          <div className="cartao"><span className="rotulo">No guichê</span><b>{t?.emAtendimento ?? '—'}</b></div>
          <div className="cartao"><span className="rotulo">Finalizadas</span><b>{t?.finalizadas ?? '—'}</b></div>
          <div className="cartao"><span className="rotulo">Ausentes</span><b>{t?.ausentes ?? '—'}</b></div>
        </div>

        <section className="secao cartao">
          <h2>Por serviço</h2>
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead><tr><th>Serviço</th><th className="num">Aguardando</th><th className="num">Finalizadas</th><th className="num">Espera média</th><th className="num">Atendimento médio</th><th className="num">Maior espera agora</th></tr></thead>
              <tbody>
                {rel?.porServico.map((s) => (
                  <tr key={s.servicoId}>
                    <td>{s.nome}</td>
                    <td className="num">{s.aguardando}</td>
                    <td className="num">{s.finalizadas}</td>
                    <td className="num">{s.esperaMediaMin} min</td>
                    <td className="num">{s.atendimentoMedioMin} min</td>
                    <td className="num" style={s.maiorEsperaAtualMin > (rel?.limiteEsperaMin ?? 20) ? { color: 'var(--aviso)', fontWeight: 700 } : undefined}>{s.maiorEsperaAtualMin} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="gestor-grade">
          <section className="secao cartao">
            <h2>Guichês</h2>
            <div className="tabela-rolagem">
              <table className="tabela">
                <thead><tr><th>Guichê</th><th>Situação</th><th>Atendente</th><th className="num">Finalizadas</th><th></th></tr></thead>
                <tbody>
                  {guiches.map((g) => {
                    const r = rel?.porGuiche.find((x) => x.guicheId === g.id);
                    return (
                      <tr key={g.id}>
                        <td>{g.nome}</td>
                        <td><span className={`etiqueta ${g.status}`}>{STATUS_GUICHE[g.status]}</span></td>
                        <td>{g.atendente ?? <span className="apagado">—</span>}</td>
                        <td className="num">{r?.finalizadas ?? 0}</td>
                        <td>
                          {g.status === 'fechado' ? (
                            abrindo === g.id ? (
                              <form className="linha-abrir" onSubmit={(e) => { e.preventDefault(); abrir(g.id); }}>
                                <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="nome" autoFocus />
                                <Botao disabled={!nome.trim()} type="submit">Abrir</Botao>
                              </form>
                            ) : <Botao variante="secundario" onClick={() => { setAbrindo(g.id); setNome(''); }}>Abrir</Botao>
                          ) : (
                            <Botao variante="secundario" disabled={g.status !== 'livre'} onClick={() => agir(() => api.acaoGuiche(g.id, 'fechar'))}>Fechar</Botao>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="secao cartao">
            <h2>Por tipo de senha</h2>
            <table className="tabela">
              <thead><tr><th>Tipo</th><th className="num">Emitidas</th><th className="num">Espera média</th></tr></thead>
              <tbody>
                <tr><td>Normal</td><td className="num">{rel?.porTipo.normal.emitidas ?? 0}</td><td className="num">{rel?.porTipo.normal.esperaMediaMin ?? 0} min</td></tr>
                <tr><td>Prioritária</td><td className="num">{rel?.porTipo.prioritaria.emitidas ?? 0}</td><td className="num">{rel?.porTipo.prioritaria.esperaMediaMin ?? 0} min</td></tr>
              </tbody>
            </table>
            <p className="pequeno apagado">Prioritária entra na fila como se tivesse chegado 15 min antes; quem passa de 20 min esperando gera alerta.</p>
            <h2 style={{ marginTop: 18 }}>Fim do expediente</h2>
            {confirmando ? (
              <div className="confirmacao">
                <span>Isso apaga todas as senhas de hoje e fecha os guichês. Confirma?</span>
                <Botao variante="perigo" onClick={zerar}>Sim, zerar o dia</Botao>
                <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
              </div>
            ) : (
              <Botao variante="secundario" onClick={() => setConfirmando(true)}>Zerar o dia</Botao>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
