/* Ride — service worker: keeps the app working with no internet. */
const VERSION = 'ride-v1.13.0';
const TILES = 'ride-tiles'; // map tiles already seen, kept so those places still show without internet
const TILE_MAX = 400;
const SHELL = ['./', './index.html', './vehicles-database-v3.js', './motos-database.js', './offers-catalog.js', './offers.json', './storage-idb.js', './cloud-auth.js', './manifest.webmanifest', './icons/logo.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin && req.destination === 'image' && /\/\d{1,2}\/\d+\/\d+(@2x)?\.(png|jpe?g|webp)$/i.test(url.pathname)) { // map tiles of any provider
    e.respondWith(caches.open(TILES).then(c => c.match(req, { ignoreVary: true }).then(hit => hit || fetch(req).then(r => {
      if (r && r.ok) { c.put(req, r.clone()).then(() => c.keys()).then(ks => { if (ks.length > TILE_MAX) return Promise.all(ks.slice(0, ks.length - TILE_MAX).map(k => c.delete(k))); }).catch(() => {}); }
      return r;
    }))));
    return;
  }
  const runtime = /cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(url.host);
  if (url.origin !== location.origin && !runtime) return;
  // App page: network first (to pick up updates), cache as fallback.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('./index.html', c)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  // Everything else (fonts, icons): cache first.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); }
    return r;
  })));
});
