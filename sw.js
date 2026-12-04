/* Service worker — lecture hors connexion. Généré automatiquement : ne pas modifier à la main. */
'use strict';
const VERSION = '91bb6afdba3c';
const CACHE = 'maalim-manhaj-' + VERSION;
const FILES = [
  "./",
  "./assets/app.js",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon-32.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-192.png",
  "./assets/icons/icon-maskable-512.png",
  "./assets/style.css",
  "./fonts/amiri-arabic-400-normal.woff2",
  "./fonts/amiri-arabic-700-normal.woff2",
  "./fonts/amiri-latin-400-normal.woff2",
  "./fonts/amiri-latin-700-normal.woff2",
  "./fonts/amiri-latin-ext-400-normal.woff2",
  "./fonts/amiri-latin-ext-700-normal.woff2",
  "./fonts/amiri-quran-arabic-400-normal.woff2",
  "./fonts/amiri-quran-latin-400-normal.woff2",
  "./fonts/cormorant-garamond-latin-500-italic.woff2",
  "./fonts/cormorant-garamond-latin-500-normal.woff2",
  "./fonts/cormorant-garamond-latin-600-normal.woff2",
  "./fonts/cormorant-garamond-latin-700-normal.woff2",
  "./fonts/cormorant-garamond-latin-ext-500-italic.woff2",
  "./fonts/cormorant-garamond-latin-ext-500-normal.woff2",
  "./fonts/cormorant-garamond-latin-ext-600-normal.woff2",
  "./fonts/cormorant-garamond-latin-ext-700-normal.woff2",
  "./fonts/fonts.css",
  "./fonts/licences/amiri-OFL.txt",
  "./fonts/licences/amiri-quran-OFL.txt",
  "./fonts/licences/cormorant-garamond-OFL.txt",
  "./fonts/licences/source-serif-4-OFL.txt",
  "./fonts/source-serif-4-latin-ext-opsz-italic.woff2",
  "./fonts/source-serif-4-latin-ext-opsz-normal.woff2",
  "./fonts/source-serif-4-latin-opsz-italic.woff2",
  "./fonts/source-serif-4-latin-opsz-normal.woff2",
  "./index.html",
  "./manifest.webmanifest"
];
const INDEX = './index.html';

async function broadcast(msg){
  const list = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  list.forEach(c => c.postMessage(msg));
}

async function countCached(){
  const cache = await caches.open(CACHE);
  let done = 0;
  for (const u of FILES){ if (await cache.match(u, { ignoreSearch: true })) done++; }
  return done;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    let done = 0;
    // fichier par fichier : un échec n'empêche pas les autres d'être mis en cache
    for (const u of FILES){
      try {
        const res = await fetch(new Request(u, { cache: 'reload' }));
        if (res.ok) await cache.put(u, res);
      } catch (e) { /* on réessaiera à la prochaine ouverture en ligne */ }
      done++;
      broadcast({ type: 'pwa-progress', done: await countCached(), total: FILES.length });
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('maalim-manhaj-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    broadcast({ type: 'pwa-progress', done: await countCached(), total: FILES.length });
  })());
});

self.addEventListener('message', event => {
  const d = event.data || {};
  if (d.type === 'pwa-status'){
    event.waitUntil(countCached().then(done => {
      if (event.source) event.source.postMessage({ type: 'pwa-progress', done, total: FILES.length, version: VERSION });
    }));
  }
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // 1. cache d'abord (paramètres d'URL ignorés)
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    // 2. puis réseau ; ce qui arrive en ligne est ajouté au cache
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      if (res.status === 404 && req.mode === 'navigate') return Response.redirect(new URL(INDEX, self.registration.scope).href, 302);
      return res;
    } catch (e) {
      // 3. hors ligne : toute page inconnue renvoie vers l'accueil
      if (req.mode === 'navigate') return Response.redirect(new URL(INDEX, self.registration.scope).href, 302);
      if ((req.headers.get('accept') || '').includes('text/html')){
        const idx = await cache.match(INDEX);
        if (idx) return idx;
      }
      return Response.error();
    }
  })());
});
