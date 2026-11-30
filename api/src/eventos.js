// Server-Sent Events: cada tela do front abre uma conexão e recebe as mudanças.
export function criarBarramento() {
  const clientes = new Set();

  const ping = setInterval(() => {
    for (const res of clientes) res.write(': ping\n\n');
  }, 25000);
  ping.unref?.();

  function conectar(req, res, estadoInicial) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    res.write(`event: estado\ndata: ${JSON.stringify(estadoInicial)}\n\n`);
    clientes.add(res);
    req.on('close', () => clientes.delete(res));
  }

  function emitir(nome, dados) {
    const mensagem = `event: ${nome}\ndata: ${JSON.stringify(dados)}\n\n`;
    for (const res of clientes) res.write(mensagem);
  }

  function fechar() {
    clearInterval(ping);
    for (const res of clientes) res.end();
    clientes.clear();
  }

  return { conectar, emitir, fechar, get conectados() { return clientes.size; } };
}
