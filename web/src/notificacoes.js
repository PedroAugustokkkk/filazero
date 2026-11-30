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

// Devolve 'ativo', 'default', 'denied', 'sem-suporte' ou lança erro.
// Chamar de novo é seguro: se a API reiniciou e trocou a chave, refaz a inscrição.
export async function ativarPush(senhaId) {
  if (!pushSuportado()) return 'sem-suporte';
  if (Notification.permission !== 'granted') return Notification.permission;

  await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
  const registro = await navigator.serviceWorker.ready;
  const { chave } = await api.chavePush();
  const bytes = chaveEmBytes(chave);

  let inscricao = await registro.pushManager.getSubscription();
  if (inscricao && !mesmaChave(inscricao.options?.applicationServerKey, bytes)) {
    await inscricao.unsubscribe();
    inscricao = null;
  }
  inscricao ??= await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
  await api.inscreverPush(senhaId, inscricao.toJSON());
  return 'ativo';
}

// Pede para a API mandar uma notificação de teste para este celular.
export async function testarPush() {
  const registro = await navigator.serviceWorker.ready;
  const inscricao = await registro.pushManager.getSubscription();
  if (!inscricao) throw new Error('este navegador ainda não está inscrito');
  return api.testarPush(inscricao.toJSON());
}
