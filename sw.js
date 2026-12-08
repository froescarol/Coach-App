const CACHE_NAME = "treino-dieta-pwa-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css",
  "./data/alimentos.json",
  "./js/main.js",
  "./js/storage.js",
  "./js/treino.js",
  "./js/dieta.js",
  "./js/peso.js",
  "./js/ui.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});