const CACHE_NAME = 'nakama-cache-v2';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/nakama-cat.png'
];

self.addEventListener('install', event => {
  // Forzar la activación inmediata del nuevo Service Worker
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return Promise.allSettled(urlsToCache.map(url => cache.add(url)));
      })
  );
});

self.addEventListener('activate', event => {
  // Reclamar el control inmediato de todas las pestañas abiertas
  event.waitUntil(clients.claim());
  
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  
  // Excluir peticiones de la API para no cachear datos vivos
  if (event.request.url.includes('/api/')) return;

  // Estrategia: Network First (Red primero), si falla, usa Caché.
  // Esto asegura que los usuarios siempre vean la versión más reciente al recargar.
  event.respondWith(
    fetch(event.request)
      .then(networkResponse => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});
