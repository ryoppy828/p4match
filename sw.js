const CACHE = 'ttm-v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// ページ本体は通信できれば最新を読み込む（3秒で応答がなければ保存済みを使う）。それ以外は保存済みを先に返す
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(async c => {
      const net = fetch(e.request).then(r => { if (r && r.ok) c.put('./index.html', r.clone()); return r; }).catch(() => null);
      const timeout = new Promise(res => setTimeout(() => res(null), 3000));
      const r = await Promise.race([net, timeout]);
      return r || (await c.match('./index.html')) || (await net) || new Response('オフラインで、まだ保存されていません', { status: 503 });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || new Response('オフラインで、まだ保存されていません', { status: 503 });
  }));
});
