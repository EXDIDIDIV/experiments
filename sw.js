/*
 * Service Worker
 *
 * This service worker caches the core site assets during installation and
 * serves them from cache when offline. It uses a network-first strategy
 * for other requests, falling back to the cache when the network is
 * unavailable. When activated, it clears out old caches.
 */

const CACHE_NAME = 'experiments-site-cache-v1';
// List of core assets to precache. Add any additional files here that
// should be available offline. Subfolder content will be cached on-demand.
const ASSETS = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/manifest.json',
  '/sw.js'
];

// Install event: cache the core assets
self.addEventListener('install', (event) => {
  // Force the waiting service worker to become the active service worker
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

// Activate event: remove old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    })
  );
});

// Fetch event: network-first for most requests, fallback to cache when offline
self.addEventListener('fetch', (event) => {
  const request = event.request;
  // Only handle GET requests
  if (request.method !== 'GET') {
    return;
  }
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        // Cache the response for future offline access
        return caches.open(CACHE_NAME).then((cache) => {
          // Only cache valid responses from same-origin resources
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            networkResponse.type === 'basic'
          ) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        });
      })
      .catch(() => {
        // Fallback: return from cache when offline or network fails
        return caches.match(request).then((response) => {
          // If request is for a navigation page, return the cached index
          if (!response && request.headers.get('accept')?.includes('text/html')) {
            return caches.match('/index.html');
          }
          return response;
        });
      })
  );
});