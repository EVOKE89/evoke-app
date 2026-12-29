const CACHE_NAME = 'evoke-shell-v9.2.1-unified-ux1';
const BASE_URL = new URL('./', self.location.href);
const APP_SHELL = [
  '',
  'index.html',
  'styles.css',
  'styles.css?v=9.0.4-layout1-focus1',
  'app.js',
  'app.js?v=9.2.1',
  'assets/ux-v921.js?v=9.2.1',
  'assets/ux-v921.css?v=9.2.1',
  'assets/swmm-v910.css?v=9.2.0',
  'assets/swmm-v910-config.js?v=9.2.0',
  'assets/swmm-v910.js?v=9.2.0',
  'assets/swmm-v910-cover.svg',
  'assets/journal-v913.js?v=9.2.0',
  'assets/schedule-v914.js?v=9.2.0',
  'assets/conference-v915.js?v=9.2.0',
  'assets/collective-v916.js?v=9.2.0',
  'assets/pilot-v920.js?v=9.2.1',
  'assets/visual-v82.js',
  'assets/calendar-v85.js',
  'assets/qr-v86.js',
  'assets/promo-v901.js?v=9.0.4',
  'assets/insights-v902.js?v=9.0.4',
  'assets/partners-v903.js?v=9.0.4',
  'assets/discovery-v904.js?v=9.0.4',
  'assets/editions-v86.js',
  'assets/editions-v86.js?v=9.0.4',
  'assets/impact-v87.js',
  'assets/impact-v87.js?v=9.0.4',
  'assets/source-v894.js',
  'assets/source-v894.js?v=9.0.4',
  'assets/onboarding-v891.js',
  'assets/onboarding-v891.js?v=9.2.1',
  'assets/pilot-v88-config.js',
  'assets/pilot-v88.js',
  'assets/cloud-config.js',
  'assets/cloud-v7.js',
  'assets/publishing-v71.js',
  'assets/community-v72.js',
  'assets/organizers-v73.js',
  'assets/organizers-v73.js?v=9.2.1',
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

// Cache only the known static shell, not arbitrary URLs, query strings, media or API responses.
const SHELL_SET = new Set(APP_SHELL);
const INDEX = new URL('index.html',BASE_URL).href;
self.addEventListener('install',event=>{
  // Fail atomically if the deployed shell is incomplete. Existing worker stays active.
  event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(APP_SHELL.map(url=>new Request(url,{cache:'reload'})))));
  // A waiting update must not interrupt someone's unsaved edits.
});
self.addEventListener('message',event=>{
  if(event.data?.type==='EVOKE_ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('evoke-shell-')&&k!==CACHE_NAME).map(k=>caches.delete(k)));await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==BASE_URL.origin||r.headers.has('authorization'))return;
  if(r.mode==='navigate'&&(u.pathname===BASE_URL.pathname||u.pathname===new URL(INDEX).pathname)){
    // Query parameters still reach the page via location; never use them as cache keys.
    event.respondWith(caches.open(CACHE_NAME).then(c=>c.match(INDEX)).then(x=>x||fetch(r)));return;
  }
  if(u.hash||!SHELL_SET.has(u.href))return;
  event.respondWith(caches.open(CACHE_NAME).then(c=>c.match(u.href)).then(x=>x||fetch(r)));
});
