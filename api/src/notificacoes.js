// Notificação no celular mesmo com o navegador fechado (Web Push).
// O celular manda a "inscrição" que o navegador gerou; quando a senha chega perto
// ou é chamada, a API empurra a mensagem para o serviço de push do navegador.
import webpush from 'web-push';

export class Notificador {
  #inscricoes = new Map();   // senhaId -> inscrição do navegador
  #enviadas = new Set();     // `${senhaId}:${motivo}`, para não repetir o mesmo aviso
  #chaves;
  #enviar;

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

  // Envia uma vez por motivo (a rechamada tem motivo próprio, por isso toca de novo).
  async avisar(senhaId, motivo, mensagem) {
    const inscricao = this.#inscricoes.get(senhaId);
    const chave = `${senhaId}:${motivo}`;
    if (!inscricao || this.#enviadas.has(chave)) return false;
    this.#enviadas.add(chave);
    try {
      await this.#enviar(inscricao, JSON.stringify({ ...mensagem, senhaId }), { TTL: 300, urgency: 'high' });
      return true;
    } catch (e) {
      // 404/410: o navegador cancelou a inscrição; não adianta tentar de novo
      if (e?.statusCode === 404 || e?.statusCode === 410) this.esquecer(senhaId);
      else console.warn(`push para ${senhaId} falhou:`, e?.statusCode ?? e?.message ?? e);
      return false;
    }
  }
}
