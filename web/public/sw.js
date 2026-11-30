// Service worker do FilaZero: recebe o push da API e mostra a notificação,
// mesmo com a página fechada. Não guarda cache; o site continua sendo o da rede.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));

self.addEventListener('push', (ev) => {
  let dados = {};
  try {
    dados = ev.data ? ev.data.json() : {};
  } catch {
    dados = { corpo: ev.data ? ev.data.text() : '' };
  }
  ev.waitUntil(self.registration.showNotification(dados.titulo || 'FilaZero', {
    body: dados.corpo || '',
    tag: `filazero-${dados.senhaId || 'aviso'}`,
    renotify: true,
    vibrate: [400, 150, 400, 150, 400],
    icon: 'icone-192.png',
    badge: 'icone-192.png',
    data: { senhaId: dados.senhaId || null },
  }));
});

// Tocar na notificação abre (ou traz para frente) a tela da senha.
self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const id = ev.notification.data && ev.notification.data.senhaId;
  const url = new URL(id ? `./?senha=${id}#/celular` : './#/celular', self.registration.scope).href;
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abertas) => {
    const tela = abertas.find((c) => c.url.includes('#/celular'));
    return tela ? tela.focus() : self.clients.openWindow(url);
  }));
});
