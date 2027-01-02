/* Hotel Registration Card - service worker.
   Always tries the internet first, so a new index.html uploaded to GitHub is used the next time the app is opened.
   Only when there is no internet does it use the last saved copy, so the app still opens offline.
   This file never needs to change when index.html changes. */
const CACHE = 'esh-app-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;              // connection service, fonts, etc. go straight to the internet
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req, { cache: 'no-store' });
      if (res && res.ok && (req.mode === 'navigate' || !url.search)) cache.put(req.mode === 'navigate' ? 'index.html' : req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const hit = await cache.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') { const idx = await cache.match('index.html', { ignoreSearch: true }); if (idx) return idx; }
      return Response.error();
    }
  })());
});
