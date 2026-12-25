// Fresh when there is a connection, last known copy when there is not.
const CACHE = 'claykeep-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('claykeep-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const ours = url.origin === location.origin;
  if (e.request.method !== 'GET' || !(ours || url.hostname.endsWith('open-meteo.com'))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(e.request);
      if (fresh.ok) cache.put(e.request, fresh.clone());
      return fresh;
    } catch (err) {
      const kept = await cache.match(e.request, { ignoreSearch: ours });
      if (kept) return kept;
      throw err;
    }
  })());
});
