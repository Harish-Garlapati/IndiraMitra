// IndiraMitra Service Worker — Safe App-Shell & Static Asset Caching
// STRICT SECURITY INVARIANT:
// NEVER cache /api/* responses, authentication tokens, passwords, or private member financial PII.
const CACHE_NAME = 'indiramitra-shell-v1';
const OFFLINE_FALLBACK = '/offline.html';
const STATIC_ASSETS = [
  '/',
  '/login',
  '/offline.html',
  '/manifest.json',
  '/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      ),
  );
  self.clients.claim();
});

function isSafeStaticAsset(url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/_next/static/') ||
      url.pathname.startsWith('/icons/') ||
      url.pathname === '/manifest.json' ||
      url.pathname === '/icon.svg' ||
      url.pathname === '/offline.html')
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Never intercept non-GET requests, cross-origin traffic, API endpoints, or auth-header requests
  if (
    req.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    req.headers.has('authorization')
  ) {
    return;
  }

  // Navigation requests: network-first, falling back to offline screen (never cache personalized HTML blindly)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => {
        const cachedPage = await caches.match(req);
        return cachedPage || (await caches.match(OFFLINE_FALLBACK)) || Response.error();
      }),
    );
    return;
  }

  // Immutable Next static bundles & app icons: cache-first with safe network update
  if (isSafeStaticAsset(url)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => undefined);
          }
          return res;
        });
      }),
    );
  }
});
