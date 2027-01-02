// Réseau d'abord, cache en secours (pour ouvrir l'appli hors connexion)
const C = 'objectif-s-plus-v13', CORPS = 'corps-1'; // CORPS : à changer si corps.bin change
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== C && n !== CORPS).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const key = e.request.url.split('?')[0];
  if (/\/corps\/corps\.(bin|json)$/.test(key)) { e.respondWith(caches.open(CORPS).then((c) => c.match(key).then((m) => m || fetch(e.request).then((r) => { if (r.ok) c.put(key, r.clone()); return r; })))); return; }
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(C).then((c) => c.put(key, copy)); } return r; })
    .catch(() => caches.match(key)));
});
