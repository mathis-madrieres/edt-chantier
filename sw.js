
const CACHE_NAME = 'chantier-planner-paysager-v5';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// INSTALLATION
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const asset of CORE_ASSETS) {
        try {
          await cache.add(asset);
        } catch (error) {
          console.warn('Fichier non mis en cache :', asset, error);
        }
      }
    })
  );

  // Active immédiatement la nouvelle version
  self.skipWaiting();
});

// ACTIVATION
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(async (cacheNames) => {
      await Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );

      // Prend immédiatement le contrôle des pages ouvertes
      await self.clients.claim();
    })
  );
});

// GESTION DES REQUÊTES
self.addEventListener('fetch', (event) => {
  const request = event.request;

  // Ne gère que les requêtes GET
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Laisse les sites externes gérer leurs propres ressources
  if (url.origin !== self.location.origin) return;

  // PRIORITÉ AU RÉSEAU POUR LES PAGES HTML
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copie = response.clone();

            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, copie);
            });
          }

          return response;
        })
        .catch(async () => {
          return (
            await caches.match(request) ||
            await caches.match('./index.html') ||
            Response.error()
          );
        })
    );

    return;
  }

  // PRIORITÉ AU RÉSEAU POUR LES AUTRES FICHIERS
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copie = response.clone();

          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, copie);
          });
        }

        return response;
      })
      .catch(async () => {
        return (
          await caches.match(request) ||
          Response.error()
        );
      })
  );
});
