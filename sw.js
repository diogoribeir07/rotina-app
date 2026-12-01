const CACHE_NAME = 'rotina-pwa-v11';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/tokens.css',
  './css/base.css',
  './css/components.css',
  './js/app.js',
  './js/icons-svg.js',
  './js/core/schema.js',
  './js/core/db.js',
  './js/core/github-sync.js',
  './js/core/synergies.js',
  './js/core/ewma.js',
  './js/core/exercises-db.js',
  './js/core/mobility-db.js',
  './js/core/workout-calculator.js',
  './js/core/exercise-guides.js',
  './js/components/exercise-poses-data.js',
  './js/components/exercise-diagrams.js',
  './js/services/strava-ocr.js',
  './js/services/books-api.js',
  './js/services/export-service.js',
  './js/views/today-view.js',
  './js/views/move-view.js',
  './js/views/reading-view.js',
  './js/views/evolution-view.js',
  './js/views/settings-sheet.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Nunca intercetar pedidos não-GET ou origens externas (GitHub API, Google Books, Open Library, CDN OCR)
  if (req.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return networkResponse;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          return req.mode === 'navigate' ? caches.match('./index.html') : Response.error();
        })
      )
  );
});
