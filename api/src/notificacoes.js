// Notificação no celular mesmo com o navegador fechado (Web Push).
// O celular manda a "inscrição" que o navegador gerou; quando a senha chega perto
// ou é chamada, a API empurra a mensagem para o serviço de push do navegador.
import webpush from 'web-push';

export class Notificador {
  #inscricoes = new Map();   // senhaId -> inscrição do navegador
  #enviadas = new Set();     // `${senhaId}:${motivo}`, para não repetir o mesmo aviso
  #chaves;
  #enviar;
  #historico = [];           // últimos envios, para diagnóstico (sem o endereço do celular)
  #relatos = [];             // o que os celulares contaram ao tentar se inscrever

  // Sem chaves no ambiente, gera um par na subida. As inscrições também vivem só
  // na memória, então as duas coisas somem juntas quando a API reinicia, e o
  // celular se inscreve de novo ao abrir a página.
  constructor({ publica, privada, contato = 'mailto:filazero@example.com', enviar } = {}) {
    this.#chaves = publica && privada ? { publicKey: publica, privateKey: privada } : webpush.generateVAPIDKeys();
    this.#enviar = enviar ?? ((inscricao, corpo, opcoes) => webpush.sendNotification(inscricao, corpo, {
      ...opcoes,
      vapidDetails: { subject: contato, publicKey: this.#chaves.publicKey, privateKey: this.#chaves.privateKey },
    }));
  }

  get chavePublica() {
    return this.#chaves.publicKey;
  }

  get inscritos() {
    return this.#inscricoes.size;
  }

  temInscricao(senhaId) {
    return this.#inscricoes.has(senhaId);
  }

  inscrever(senhaId, inscricao) {
    this.#inscricoes.set(senhaId, inscricao);
  }

  esquecer(senhaId) {
    this.#inscricoes.delete(senhaId);
  }

  get historico() {
    return [...this.#historico];
  }

  get relatos() {
    return [...this.#relatos];
  }

  relatar({ etapa, erro, permissao, suporte, navegador } = {}) {
    const corta = (v, n) => (v == null ? null : String(v).slice(0, n));
    this.#relatos.unshift({
      em: new Date().toISOString(), etapa: corta(etapa, 40), erro: corta(erro, 300),
      permissao: corta(permissao, 20), suporte: corta(JSON.stringify(suporte ?? null), 120), navegador: corta(navegador, 200),
    });
    this.#relatos.length = Math.min(this.#relatos.length, 20);
  }

  // Manda direto para uma inscrição e devolve o resultado do serviço de push.
  async #mandar(inscricao, mensagem, motivo, senhaId = null) {
    const registro = { motivo, senhaId, em: new Date().toISOString(), ok: false, status: null, erro: null };
    try {
      const r = await this.#enviar(inscricao, JSON.stringify({ ...mensagem, senhaId }), { TTL: 300, urgency: 'high' });
      registro.ok = true;
      registro.status = r?.statusCode ?? 201;
    } catch (e) {
      registro.status = e?.statusCode ?? null;
      registro.erro = String(e?.body || e?.message || e).slice(0, 200);
      console.warn(`push (${motivo}) falhou:`, registro.status, registro.erro);
    }
    this.#historico.unshift(registro);
    this.#historico.length = Math.min(this.#historico.length, 20);
    return registro;
  }

  // Envia uma vez por motivo (a rechamada tem motivo próprio, por isso toca de novo).
  async avisar(senhaId, motivo, mensagem) {
    const inscricao = this.#inscricoes.get(senhaId);
    const chave = `${senhaId}:${motivo}`;
    if (!inscricao || this.#enviadas.has(chave)) return false;
    this.#enviadas.add(chave);
    const r = await this.#mandar(inscricao, mensagem, motivo, senhaId);
    // 404/410: o navegador cancelou a inscrição; não adianta tentar de novo
    if (r.status === 404 || r.status === 410) this.esquecer(senhaId);
    return r.ok;
  }

  // Botão "testar" do celular: não depende de senha nem mexe na fila.
  testar(inscricao) {
    return this.#mandar(inscricao, { titulo: 'FilaZero: teste', corpo: 'As notificações estão funcionando neste celular.' }, 'teste');
  }
}
