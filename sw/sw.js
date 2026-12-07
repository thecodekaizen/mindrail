/* MINDRAIL service worker. Built by vite.config.ts with the asset list baked in. */
const VERSION = '__BUILD_VERSION__';
const SHELL = `mindrail-shell-${VERSION}`;
const CONTENT = 'mindrail-content';
const PRECACHE = __PRECACHE_ASSETS__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL);
      await shell.addAll(PRECACHE);
      // Best effort: have the current edition ready before the first offline ride.
      try {
        const content = await caches.open(CONTENT);
        const latest = await fetch('/content/latest.json', { cache: 'no-cache' });
        if (latest.ok) {
          await content.put('/content/latest.json', latest.clone());
          const { path } = await latest.json();
          if (typeof path === 'string' && path.startsWith('/content/')) await content.add(path);
          await content.add('/content/editions/index.json');
        }
      } catch {
        /* offline during install: content is cached on first view instead */
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('mindrail-shell-') && k !== SHELL).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

async function networkFirst(request, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  try {
    const response = await (timeoutMs
      ? Promise.race([fetch(request), new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs))])
      : fetch(request));
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw new Error('offline and not cached');
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(SHELL)).put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Sync API: always live, never cached.
  if (url.pathname.startsWith('/api/')) return;

  // SPA navigations: try the network briefly, fall back to the cached shell.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL, 3000).catch(() => caches.match('/index.html')));
    return;
  }
  // Editions: fresh when online, last good copy only when the network fails. No timeout here:
  // a slow network must not pass yesterday's latest.json off as fresh. The app has its own
  // timeout and falls back to its device copy with an "offline copy" banner.
  if (url.pathname.startsWith('/content/')) {
    event.respondWith(networkFirst(request, CONTENT));
    return;
  }
  // Hashed build assets and fonts never change: cache first.
  event.respondWith(cacheFirst(request));
});
