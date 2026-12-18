/* Unser Zuhause: hält die App auf dem Handy bereit, damit sie auch ohne Netz startet.
   Eine neue Version wird erst nach „Neu laden“ aktiv, damit alle Dateien zusammenpassen. */
const V = 'zuhause-7eb0b7f23e95';
const FILES = ["./", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "index.html", "manifest.webmanifest", "shim.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).catch(() => {})); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('zuhause-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin || u.pathname.endsWith('/firebase-config.json')) return;
  if (r.mode === 'navigate') { e.respondWith(caches.match('./', { cacheName: V }).then(hit => hit || fetch(r))); return; }
  e.respondWith(caches.match(r, { ignoreSearch: true, cacheName: V }).then(hit => hit || fetch(r)));
});
