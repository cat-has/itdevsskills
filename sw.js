/* Daybreak service worker */
const VERSION = 'v1.0.0';
const STATIC_CACHE = `daybreak-static-${VERSION}`;
const RUNTIME_CACHE = `daybreak-runtime-${VERSION}`;
const OFFLINE_URL = 'offline.html';

const PRECACHE = [
  './',
  'index.html',
  OFFLINE_URL,
  'manifest.webmanifest',
  'css/styles.css',
  'js/app.js',
  'favicon.ico',
  'favicon.svg',
  'apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-192.png',
  'icons/icon-maskable-512.png',
  'icons/icon-96.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = [STATIC_CACHE, RUNTIME_CACHE];
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('daybreak-') && !keep.includes(n)).map((n) => caches.delete(n)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // Pages: network first, fall back to cache, then offline page
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const preload = await event.preloadResponse;
        return preload || await fetch(req);
      } catch {
        const cache = await caches.open(STATIC_CACHE);
        return (await cache.match(req, { ignoreSearch: true })) ||
               (await cache.match('index.html')) ||
               (await cache.match(OFFLINE_URL));
      }
    })());
    return;
  }

  // Assets: stale-while-revalidate
  event.respondWith((async () => {
    const cache = await caches.open(RUNTIME_CACHE);
    const cached = (await caches.match(req)) || (await cache.match(req));
    const network = fetch(req).then((res) => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  })());
});

// Push (requires a push server using your VAPID keys; see README)
self.addEventListener('push', (event) => {
  let data = { title: 'Daybreak', body: 'What is your one intention for today?' };
  try { if (event.data) data = { ...data, ...event.data.json() }; } catch {}
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body,
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-96.png',
    tag: 'daily-intention',
    data: { url: data.url || './#today' }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || './', self.registration.scope).href;
  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { await c.focus(); if ('navigate' in c) c.navigate(target); return; } }
    await clients.openWindow(target);
  })());
});

// Background sync hook (best-effort; app is local-first so this just refreshes the shell)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'refresh-shell') event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE)));
});
