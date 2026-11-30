// Server-Sent Events: cada tela do front abre uma conexão e recebe as mudanças.
export class Barramento {
  #clientes = new Set();
  #ping;

  constructor(intervaloPingMs = 25000) {
    this.#ping = setInterval(() => {
      for (const res of this.#clientes) res.write(': ping\n\n');
    }, intervaloPingMs);
    this.#ping.unref?.();
  }

  get conectados() {
    return this.#clientes.size;
  }

  conectar(req, res, estadoInicial) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    res.write(`event: estado\ndata: ${JSON.stringify(estadoInicial)}\n\n`);
    this.#clientes.add(res);
    req.on('close', () => this.#clientes.delete(res));
  }

  emitir(nome, dados) {
    const mensagem = `event: ${nome}\ndata: ${JSON.stringify(dados)}\n\n`;
    for (const res of this.#clientes) res.write(mensagem);
  }

  fechar() {
    clearInterval(this.#ping);
    for (const res of this.#clientes) res.end();
    this.#clientes.clear();
  }
}

export function criarBarramento() {
  return new Barramento();
}
