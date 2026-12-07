// Offline support: the app shell is cached, so the app opens without internet.
// Card data never passes through here: it lives encrypted in IndexedDB.
const CACHE = 'shovrit-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './icons/icon-180.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

const remember = (request, response) => {
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then((c) => c.put(request, copy));
  }
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    // Network first, so a new version shows up; the cached page when offline.
    event.respondWith(fetch(request).then((r) => remember(request, r)).catch(() => caches.match('./')));
    return;
  }
  // Built files have hashed names, so cache first is safe.
  event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((r) => remember(request, r))));
});
