// ============================================================
// DEFENSORÍA ESCOLAR PRO - Service Worker (PWA Offline)
// ============================================================

const CACHE_VERSION = 'dep-v1.6.1';
const ARCHIVOS_CACHE = [
  './',
  './index.html',
  './css/styles.css',
  './js/licencias.js',
  './js/db.js',
  './js/actas.js',
  './js/base-legal.js',
  './js/chatbot.js',
  './js/app.js',
  './manifest.json',
  './icons/logo_defensoria.png',
  './icons/logo_defensoria.jpeg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// Instalación: pre-cachear todos los recursos
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => {
      return cache.addAll(ARCHIVOS_CACHE.map(url => {
        return new Request(url, { cache: 'reload' });
      })).catch((err) => {
        // Continuar aunque algún recurso falle (ej. logo)
        console.warn('Cache install parcial:', err);
        return cache.addAll(ARCHIVOS_CACHE.filter(u => !u.includes('..')));
      });
    }).then(() => self.skipWaiting())
  );
});

// Activación: limpiar cachés antiguas
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: Estrategia Cache-First con fallback a red
self.addEventListener('fetch', (event) => {
  // Solo interceptar peticiones GET
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type === 'opaque') {
          return response;
        }
        // Guardar en caché la nueva respuesta
        const responseClone = response.clone();
        caches.open(CACHE_VERSION).then((cache) => {
          cache.put(event.request, responseClone);
        });
        return response;
      }).catch(() => {
        // Fallback offline para navegación
        if (event.request.destination === 'document') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
