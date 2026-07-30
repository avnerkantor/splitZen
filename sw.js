// Splitzen service worker: caches the app shell so it loads instantly
// and works fully offline. The app has zero runtime network
// dependencies, so cache-first is safe. Bump CACHE_NAME on each deploy
// to invalidate old copies.
const CACHE_NAME = "splitzen-v3";
const ASSETS = [
    "./",
    "./index.html",
    "./styles.css",
    "./core.js",
    "./sports.js",
    "./app.js",
    "./manifest.webmanifest",
    "./icon-192.png",
    "./icon-512.png"
];

self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function (cache) { return cache.addAll(ASSETS); })
    );
    self.skipWaiting();
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (key) {
                if (key !== CACHE_NAME) return caches.delete(key);
            }));
        })
    );
    self.clients.claim();
});

self.addEventListener("fetch", function (event) {
    if (event.request.method !== "GET") return;
    event.respondWith(
        caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
            // ignoreSearch: a share link (?s=...) should still hit the
            // cached app shell; the state param is read client-side.
            return cached || fetch(event.request);
        })
    );
});
