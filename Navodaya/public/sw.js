const APP_BASE = new URL('./', self.location.href);
const CACHE_PREFIX = 'wonder-world-vocab-';
const CACHE_NAME = 'wonder-world-vocab-v3';
const CORE_ASSETS = [
  new URL('./', APP_BASE).href,
  new URL('index.html', APP_BASE).href,
  new URL('manifest.webmanifest', APP_BASE).href,
  new URL('icon.svg', APP_BASE).href,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const appPath = new URL('./', APP_BASE).pathname;
  if (url.origin !== self.location.origin || !url.pathname.startsWith(appPath)) return;
  if (url.pathname.includes('/api/')) return;

  const isNavigation = request.mode === 'navigate' ||
    request.destination === 'document' ||
    url.pathname === appPath ||
    url.pathname === appPath + 'index.html';

  if (isNavigation) {
    // Always prefer the newest deployed HTML; use the cached shell only offline.
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          return (await caches.match(request)) ||
            (await caches.match(new URL('index.html', APP_BASE).href)) ||
            Response.error();
        })
    );
    return;
  }

  // Cache static assets after the first successful network response.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      });
    })
  );
});
