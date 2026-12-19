/* ЛинТех 28 — офлайн-оболочка и уведомления.
   Статика отдаётся сразу из кэша (cache-first), а index.html —
   stale-while-revalidate: интерфейс открывается мгновенно, обновление идёт в фоне. */
const CACHE = 'lt28-shell-v17';
const SHELL = [
  './', './index.html', './css/app.css?v=12', './js/store.js?v=7', './js/api.js?v=4',
  './js/fx.js?v=4', './js/ui.js?v=16', './manifest.json',
  './img/logo.png', './img/lintex.png', './img/logo-old.png',
];
const ICON_URL = new URL('img/logo.png', self.registration.scope).href;
const SCOPE_PATH = new URL(self.registration.scope).pathname;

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

function cachePut(request, response) {
  caches.open(CACHE).then((c) => c.put(request, response)).catch(() => {});
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Данные школьного сайта (../data/*.json) не обрабатываем здесь: у приложения свой кэш.
  if (!url.pathname.startsWith(SCOPE_PATH)) return;

  const isNavigation = req.mode === 'navigate' ||
    url.pathname === SCOPE_PATH || url.pathname === SCOPE_PATH + 'index.html';

  if (isNavigation) {
    // Stale-while-revalidate: показываем сохранённый index.html сразу,
    // свежую версию забираем в фоне к следующему запуску.
    const network = fetch(req).then((r) => {
      if (r && r.ok) cachePut('./index.html', r.clone());
      return r;
    });
    e.waitUntil(network.catch(() => {}));
    e.respondWith((async () => {
      try {
        const cache = await caches.open(CACHE);
        const cached = await cache.match('./index.html');
        if (cached) return cached;
      } catch (err) {}
      try {
        return await network;
      } catch (err) {
        return new Response('Нет сети, сохранённая версия ещё не загружена', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })());
    return;
  }

  // Версионированные скрипты, стили, картинки и manifest — cache-first.
  e.respondWith((async () => {
    try {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) cachePut(req, res.clone());
      return res;
    } catch (err) {
      const fallback = await caches.match(req).catch(() => null);
      return fallback || new Response('', { status: 503 });
    }
  })());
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
