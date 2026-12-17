/* ЛинТех 28 — офлайн-оболочка и уведомления. Сеть в приоритете:
   обновления приходят сразу, кэш остаётся только запасным вариантом без связи. */
const CACHE = 'lt28-shell-v15';
const SHELL = [
  './', './index.html', './css/app.css?v=11', './js/store.js?v=7', './js/api.js?v=3',
  './js/fx.js?v=4', './js/ui.js?v=14', './manifest.json',
  './img/logo.png', './img/lintex.png', './img/logo-old.png',
];
const ICON_URL = new URL('img/logo.png', self.registration.scope).href;

function notifyOptions(payload) {
  const p = payload || {};
  const opt = {
    body: p.body || '',
    icon: p.icon || ICON_URL,
    badge: p.badge || ICON_URL,
    data: { url: p.url || './' },
  };
  if (p.tag) {
    opt.tag = p.tag;
    opt.renotify = true;
  }
  return opt;
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(req).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      return r;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});

/* Уведомления из открытой вкладки/приложения: страница шлёт сюда payload,
   а service worker показывает его и обрабатывает клик. Без сервера/крона
   уведомления приходят, пока приложение открыто. */
self.addEventListener('message', (e) => {
  const msg = e.data || {};
  if (msg.type !== 'LT_NOTIFY') return;
  e.waitUntil(self.registration.showNotification(
    msg.payload && msg.payload.title ? msg.payload.title : 'ЛинТех 28',
    notifyOptions(msg.payload),
  ).catch(() => {}));
});

/* Заготовка для будущего серверного Web Push (VAPID): сервер присылает JSON
   { title, body, tag, url }, SW показывает его даже при закрытой вкладке. */
self.addEventListener('push', (e) => {
  let payload = {};
  try {
    payload = e.data ? e.data.json() : {};
  } catch (err) {
    payload = { body: e.data ? e.data.text() : '' };
  }
  e.waitUntil(self.registration.showNotification(
    payload.title || 'ЛинТех 28',
    notifyOptions(payload),
  ).catch(() => {}));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const data = e.notification.data || {};
  const target = new URL(data.url || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of all) {
      try {
        if (new URL(client.url).origin !== new URL(target).origin) continue;
        await client.focus();
        if ('navigate' in client) {
          try { await client.navigate(target); } catch (err) {}
        }
        return;
      } catch (err) {}
    }
    await clients.openWindow(target);
  })());
});
