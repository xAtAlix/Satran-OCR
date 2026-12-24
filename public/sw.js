// satranc-ocr Service Worker
const CACHE_NAME = 'satranc-ocr-v4';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './logo.svg',
  './favicon.ico',
  './favicon-48.png',
  './app-icon-192.png',
  './app-icon-512.png',
  './icon-192.png',
  './icon-512.png'
];

// Install: Statik çekirdek dosyaları önbelleğe al ve hemen aktifleştir
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// Activate: Eski önbellek sürümlerini temizle ve istemcileri devral
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// Fetch: Ağ öncelikli (Network-first), çevrimdışı fallback stratejisi
self.addEventListener('fetch', (event) => {
  // Yalnızca GET isteklerini yakala
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Geçerli bir yanıt geldiyse ve kendi originimizse önbelleğe de kopyalayabiliriz
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Ağ hatası veya çevrimdışı durumunda önbellekten sun
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // Sayfa gezinmesi ise index.html fallback
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Çevrimdışı içerik bulunamadı.', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: new Headers({ 'Content-Type': 'text/plain; charset=utf-8' })
          });
        });
      })
  );
});
