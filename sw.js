/* Iron Sharpens service worker: works offline. Core files are cached up front;
   setup.js and workouts.js are cached only if they were ever loaded. */
const CACHE = 'iron-sharpens-v7';
const CORE = ['./', 'index.html', 'app.js', 'styles.css', 'exercises.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'symbiz-compact-white.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// network first (so updates show up), cache as fallback when offline
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {      // always check for a newer file
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
