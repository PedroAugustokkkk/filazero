import { api } from './api.js';

// Push no celular: pede permissão, registra o service worker e manda a inscrição para a API.
export const pushSuportado = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext;

// No iPhone o push só existe com o site instalado na Tela de Início (iOS 16.4+).
export const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
export const instalado = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

export const permissaoAtual = () => (pushSuportado() ? Notification.permission : 'sem-suporte');

// Tem que ser chamada direto no clique (sem await antes), senão o Safari não mostra o pedido.
export function pedirPermissao() {
  if (!pushSuportado() || Notification.permission !== 'default') return Promise.resolve(permissaoAtual());
  return Notification.requestPermission();
}

function chaveEmBytes(base64) {
  const limpo = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(limpo), (c) => c.charCodeAt(0));
}

function mesmaChave(buffer, bytes) {
  if (!buffer) return false;
  const atual = new Uint8Array(buffer);
  return atual.length === bytes.length && atual.every((b, i) => b === bytes[i]);
}

// Conta para a API em que etapa o celular parou (aparece em /api/push/status).
function relatar(etapa, erro) {
  api.relatarPush({
    etapa,
    erro: erro ? `${erro.name || 'Erro'}: ${erro.message || erro}` : null,
    permissao: 'Notification' in window ? Notification.permission : 'sem Notification',
    suporte: {
      sw: 'serviceWorker' in navigator, push: 'PushManager' in window,
      notif: 'Notification' in window, seguro: window.isSecureContext, instalado: instalado(),
    },
    navegador: navigator.userAgent,
  }).catch(() => {});
}

function comPrazo(promessa, ms, mensagem) {
  return Promise.race([promessa, new Promise((_, falha) => setTimeout(() => falha(new Error(mensagem)), ms))]);
}

// Devolve 'ativo', 'default', 'denied', 'sem-suporte' ou lança erro (com a etapa na mensagem).
// Chamar de novo é seguro: se a API reiniciou e trocou a chave, refaz a inscrição.
export async function ativarPush(senhaId) {
  if (!pushSuportado()) {
    relatar('sem-suporte');
    return 'sem-suporte';
  }
  if (Notification.permission !== 'granted') {
    relatar(`permissao-${Notification.permission}`);
    return Notification.permission;
  }

  let etapa = 'registrar o service worker';
  try {
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
    etapa = 'esperar o service worker';
    const registro = await comPrazo(navigator.serviceWorker.ready, 10000, 'o service worker não ficou pronto em 10 s');
    etapa = 'buscar a chave na API';
    const { chave } = await api.chavePush();
    const bytes = chaveEmBytes(chave);

    etapa = 'inscrever no serviço de push';
    let inscricao = await registro.pushManager.getSubscription();
    if (inscricao && !mesmaChave(inscricao.options?.applicationServerKey, bytes)) {
      await inscricao.unsubscribe();
      inscricao = null;
    }
    inscricao ??= await comPrazo(
      registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }),
      15000, 'o serviço de push do navegador não respondeu em 15 s',
    );
    etapa = 'mandar a inscrição para a API';
    await api.inscreverPush(senhaId, inscricao.toJSON());
  } catch (e) {
    relatar(etapa, e);
    throw new Error(`falhou ao ${etapa}: ${e.message || e}`);
  }
  relatar('ok');
  return 'ativo';
}

// Pede para a API mandar uma notificação de teste para este celular.
export async function testarPush() {
  const registro = await navigator.serviceWorker.ready;
  const inscricao = await registro.pushManager.getSubscription();
  if (!inscricao) throw new Error('este navegador ainda não está inscrito');
  return api.testarPush(inscricao.toJSON());
}
