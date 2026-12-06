// Halsted: troque o nome do cache a cada versão publicada, senão o celular continua com a antiga
const C = 'halsted-2.0';
const F = ['./', 'index.html', 'style.css', 'base.js', 'calc.js', 'manual.js', 'logbook.js', 'core.js', 'conteudo-onco.js', 'conteudo-cg.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(F.map((u) => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x))))));
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request))); });
