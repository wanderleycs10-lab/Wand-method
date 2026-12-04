
// WAND METHOD — Service Worker existente + Web Push.
// Sem cache de dados do aluno.

importScripts('./wand-push-rota.js');

const BADGE_PUSH = new URL('./icons/pwa-v2/wand-badge-push.png', self.registration.scope).href;
const BRAND_ICON = new URL('./icons/pwa-v2/wand-oficial-192.png', self.registration.scope).href;

const PUSH_VERSAO = 'push-20261204-03';
const QA_ORIGEM = 'https://wand-method-homologacao.pages.dev';
const endpointsComprovante = {
  [QA_ORIGEM]: 'https://kcusxtfvcwqdflszqjes.supabase.co/functions/v1/wand-push-homologacao',
  'https://wandmethod.com.br': 'https://kvxdnreipuahoaostlle.supabase.co/functions/v1/wand-push-avisos',
  'https://www.wandmethod.com.br': 'https://kvxdnreipuahoaostlle.supabase.co/functions/v1/wand-push-avisos',
};

async function comprovarPush(data, etapa) {
  const endpoint = endpointsComprovante[self.location.origin];
  if (!endpoint || !data.comprovante) return;
  try {
    await fetch(endpoint, {
      method: 'POST', credentials: 'omit', redirect: 'error',
      headers: { 'Content-Type': 'text/plain' }, signal: AbortSignal.timeout(5000),
      body: JSON.stringify({ acao: 'comprovar', aviso_id: data.aviso_id,
        comprovante: data.comprovante, etapa, versao: PUSH_VERSAO }),
    });
  } catch { /* Uma falha de telemetria não interfere na notificação. */ }
}

self.addEventListener('message', event => {
  if (event.data === 'wand-push-versao') event.ports[0]?.postMessage(PUSH_VERSAO);
});

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('wand-')) {
        await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (
    req.mode === 'navigate' &&
    new URL(req.url).origin === self.location.origin
  ) {
    event.respondWith(fetch(req, { cache: 'no-store' }));
  }
});

self.addEventListener('push', event => {
  let data = {};

  try {
    data = event.data?.json() || {};
  } catch (e) {}

  if (data.type === 'wand_pre_conta' && /^[a-f0-9-]{36}$/i.test(data.id || '')) {
    event.waitUntil(self.registration.showNotification('WAND METHOD', {
      body: 'Há uma atualização na sua solicitação.',
      icon: BRAND_ICON, badge: BADGE_PUSH, tag: 'wand-pre-conta-' + data.id,
      vibrate: [160, 80, 160], data: { tipo: 'wand_pre_conta', id: data.id },
    }));
    return;
  }
  if (data.type === 'wand_aviso') {
    event.waitUntil((async () => {
      const recebimento = comprovarPush(data, 'recebido');
      const rota = globalThis.wandPushRota.destino(data.perfil, data.aviso_id, data.evento);
      if (!rota) {
        await Promise.all([recebimento, comprovarPush(data, 'rota_invalida')]);
        return;
      }
      const [titulo, descricao] = globalThis.wandPushRota.mensagem(data.evento?.tipo);
      let resultado = 'aceita_pelo_navegador';
      try {
        await self.registration.showNotification(titulo, {
          body: descricao,
          icon: BRAND_ICON,
          badge: BADGE_PUSH,
          tag: 'wand-aviso-' + data.aviso_id,
          vibrate: [160, 80, 160],
          data: { tipo: 'wand_aviso', perfil: data.perfil, id: data.aviso_id, evento: data.evento }
        });
      } catch (erro) {
        resultado = ['NotAllowedError','SecurityError'].includes(erro?.name)
          ? 'permissao_ou_bloqueio' : 'erro_exibicao';
      }
      await Promise.all([recebimento, comprovarPush(data, resultado)]);
      if (resultado !== 'aceita_pelo_navegador') return;
      const clientes = await self.clients.matchAll({ type: 'window' });
      const janela = clientes.find(cliente => cliente.focused && new URL(cliente.url).origin === self.location.origin);
      janela?.postMessage({ tipo: 'wand_aviso_exibido', perfil: data.perfil, id: data.aviso_id });
    })());
    return;
  }
  if (data.type !== 'wand_descanso') return;

  const title = 'WAND METHOD · Descanso finalizado!';

  event.waitUntil(
    self.registration.showNotification(title, {
      body: 'Seu intervalo terminou. Volte para a próxima série.',
      icon: BRAND_ICON,
      badge: BADGE_PUSH,
      tag: 'wand-descanso-' + String(data.alert_id || ''),
      renotify: true,
      data: {
        url: new URL(
          './aluno.html#treinos',
          self.registration.scope
        ).href
      },
      vibrate: [250, 120, 250]
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  const aviso = event.notification.data;
  const rota = aviso?.tipo === 'wand_pre_conta'
    ? (/^[a-f0-9-]{36}$/i.test(aviso.id || '') ? './push-interessado.html?aviso=' + aviso.id : null)
    : aviso?.tipo === 'wand_aviso'
    ? globalThis.wandPushRota.destino(aviso.perfil, aviso.id, aviso.evento)
    : './aluno.html#treinos';
  if (!rota) return;
  const destino = new URL(rota, self.registration.scope);
  const url = destino.href;

  event.waitUntil((async () => {
    const list = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    const existing = list.find(c =>
      new URL(c.url).origin === self.location.origin &&
      new URL(c.url).pathname.replace(/\.html$/, '') === destino.pathname.replace(/\.html$/, '')
    );

    if (existing) {
      await existing.focus();
      await existing.navigate(url);
      return;
    }

    await self.clients.openWindow(url);
  })());
});
