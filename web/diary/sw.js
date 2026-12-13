/* ЛинТех 28 — офлайн-оболочка. Данные идут по сети, статика — из кэша. */
const CACHE = 'lt28-shell-v7';
const SHELL = [
  './', './index.html', './css/app.css?v=7', './js/store.js?v=4', './js/api.js?v=3',
  './js/fx.js?v=1', './js/ui.js?v=7', './manifest.json',
  './img/logo.png', './img/lintex.png', './img/logo-old.png',
];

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
  if (/\/data\/.+\.json$/.test(url.pathname)) {
    e.respondWith(
      fetch(req).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return r;
      }).catch(() => caches.match(req))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      return r;
    }).catch(() => caches.match('./index.html')))
  );
});
