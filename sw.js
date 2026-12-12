// Service Worker PWA — Damblain ()
const APP_CACHE = 'damblain-ma-ville-app-v083429';
const MEDIA_CACHE = 'damblain-ma-ville-media-v083429';
const TILE_CACHE = 'damblain-ma-ville-tiles-v1';

const APP_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './data/config.js',
  './data/etapes.js',
  './data/i18n.js',
  './data/i18n_steps.js',
  './images/icon.jpg'
];

const MEDIA_ASSETS = [
  "./images/cover.jpg",
  "./audio/intro.mp3",
  "./audio/outro.mp3",
  "./images/etape-01.jpg",
  "./audio/etape-01.mp3",
  "./images/etape-02.jpg",
  "./audio/etape-02.mp3",
  "./images/etape-03.jpg",
  "./audio/etape-03.mp3",
  "./images/etape-04.jpg",
  "./audio/etape-04.mp3",
  "./images/etape-05.jpg",
  "./audio/etape-05.mp3",
  "./images/etape-06.jpg",
  "./audio/etape-06.mp3",
  "./images/etape-07.jpg",
  "./audio/etape-07.mp3",
  "./images/etape-08.jpg",
  "./audio/etape-08.mp3",
  "./images/etape-09.jpg",
  "./audio/etape-09.mp3",
  "./images/etape-10.jpg",
  "./audio/etape-10.mp3",
  "./images/etape-11.jpg",
  "./audio/etape-11.mp3",
  "./images/plan-etape-11.jpg",
  "./images/etape-11-repere-01.jpg",
  "./audio/etape-11-repere-01.mp3",
  "./images/etape-11-repere-02.jpg",
  "./audio/etape-11-repere-02.mp3",
  "./images/etape-12.jpg",
  "./audio/etape-12.mp3"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(APP_CACHE).then((cache) => cache.addAll(APP_ASSETS)),
      caches.open(MEDIA_CACHE).then((cache) => Promise.allSettled(MEDIA_ASSETS.map((u) => cache.add(u))))
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const valid = new Set([APP_CACHE, MEDIA_CACHE, TILE_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !valid.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isTileUrl(url) {
  return url.hostname.includes('data.geopf.fr') ||
         url.hostname.includes('tile.openstreetmap.org') ||
         url.hostname.includes('arcgisonline.com');
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (isTileUrl(url)) {
    event.respondWith(
      caches.open(TILE_CACHE).then((cache) =>
        cache.match(req).then((cached) => cached || fetch(req).then((res) => {
          if (res && res.status === 200) cache.put(req, res.clone());
          return res;
        }).catch(() => cached || new Response('', { status: 503 })))
      )
    );
    return;
  }
  if (url.origin === self.location.origin && (url.pathname.includes('/audio/') || url.pathname.includes('/images/'))) {
    if (req.headers.has('range')) return;
    event.respondWith(
      caches.open(MEDIA_CACHE).then((cache) =>
        cache.match(req).then((cached) => cached || fetch(req).then((res) => {
          if (res && res.status === 200) cache.put(req, res.clone());
          return res;
        }))
      )
    );
    return;
  }
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(APP_CACHE).then((cache) => cache.put(req, clone));
        }
        return res;
      }).catch(() => caches.match(req))
    );
  }
});
