const CACHE_NAME = 'pwa-button-cache-v1';
const urlsToCache = [
  '.',                 // index.html (относительный путь)
  'index.html',
  'manifest.json',
  'sw.js'
];

// Устанавливаем service worker и кэшируем файлы
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Кэш открыт');
        return cache.addAll(urlsToCache);
      })
      .then(() => self.skipWaiting()) // активируем сразу
  );
});

// Очищаем старые кэши при активации
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cache => {
          if (cache !== CACHE_NAME) {
            console.log('Удаляем старый кэш:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Стратегия: сначала кэш, при отсутствии — сеть
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response;
        }
        // Клонируем запрос, так как он может быть использован только раз
        const fetchRequest = event.request.clone();
        return fetch(fetchRequest).then(
          networkResponse => {
            // Проверяем, получили ли валидный ответ
            if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
              return networkResponse;
            }
            // Клонируем ответ для кэша и для браузера
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });
            return networkResponse;
          }
        );
      })
  );
});
