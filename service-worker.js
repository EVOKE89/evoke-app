const CACHE_NAME = 'evoke-shell-v3';
const BASE_URL = new URL('./', self.location.href);
const APP_SHELL = [
  '',
  'index.html',
  'styles.css',
  'app.js',
  'manifest.webmanifest',
  'assets/evoke-icon.svg',
  'assets/evoke-192.png',
  'assets/evoke-512.png',
  'assets/evoke-maskable-512.png'
].map(path => new URL(path, BASE_URL).toString());

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith("evoke-shell-") && key !== CACHE_NAME).map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (new URL(request.url).pathname.includes('/.netlify/functions/')) return;
  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response && response.ok && request.destination !== 'document') {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(new URL('index.html', BASE_URL).toString())))
  );
});
