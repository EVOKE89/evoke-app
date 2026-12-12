const CACHE_NAME = 'evoke-shell-v8.2-visual-studio';
const BASE_URL = new URL('./', self.location.href);
const APP_SHELL = [
  '',
  'index.html',
  'styles.css',
  'app.js',
  'assets/visual-v82.js',
  'assets/cloud-config.js',
  'assets/cloud-v7.js',
  'assets/publishing-v71.js',
  'assets/community-v72.js',
  'assets/organizers-v73.js',
  'assets/compose-v80.js',
  'assets/ai-v81.js',
  'assets/ai-v81-config.js',
  'assets/swmm-2026.svg',
  'assets/covers/classical.svg',
  'assets/covers/jazz.svg',
  'assets/covers/country.svg',
  'assets/covers/rock.svg',
  'assets/covers/holiday.svg',
  'assets/covers/karaoke.svg',
  'assets/covers/folk.svg',
  'assets/covers/electronic.svg',
  'assets/covers/festival.svg',
  'assets/covers/art.svg',
  'assets/covers/film.svg',
  'assets/covers/community.svg',
  'assets/covers/music.svg',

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
  if (new URL(request.url).pathname.endsWith('/events.json')) return;
  event.respondWith(
    fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || Response.error()))
  );
});
