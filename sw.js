const CACHE_NAME = "fluide-shell-v111";
const APP_SHELL = [
  "./mobile.css?v=1",
  "./",
  "./index.html",
  "./catalog.html",
  "./all.html",
  "./hits.html",
  "./wardrobe.html",
  "./selection.html",
  "./results.html",
  "./product.html",
  "./cart.html",
  "./coming-soon.html",
  "./coming-soon.html?section=exclusive",
  "./coming-soon.html?section=actions",
  "./fonts.css?v=1",
  "./shared-header.css?v=1",
  "./catalog.css?v=18",
  "./catalog.js?v=4",
  "./session.css?v=1",
  "./session.js?v=1",
  "./images/menu/author-cover.webp",
  "./images/menu/petals.webp",
  "./логотип FLUIDE белый.svg",
  "./selection.css?v=7",
  "./results.css?v=14",
  "./hits.css?v=2",
  "./wardrobe.css?v=28",
  "./product.css?v=15",
  "./cart.css?v=8",
  "./coming-soon.css?v=4",
  "./pwa.js?v=38",
  "./selection.js?v=12",
  "./selection-engine.js?v=2",
  "./results.js?v=26",
  "./hits.js?v=7",
  "./wardrobe-engine.js?v=4",
  "./wardrobe.js?v=27",
  "./similarity-engine.js?v=1",
  "./product.js?v=27",
  "./cart.js?v=7",
  "./coming-soon.js?v=5",
  "./fragrances.json?v=6",
  "./products.json?v=7",
  "./images/fragrances/thumbs/129.webp",
  "./images/fragrances/thumbs/029.webp",
  "./images/fragrances/thumbs/195.webp",
  "./images/fragrances/thumbs/198.webp",
  "./images/fragrances/thumbs/503.webp",
  "./images/fragrances/thumbs/071.webp",
  "./images/fragrances/thumbs/091.webp",
  "./images/fragrances/thumbs/505.webp",
  "./images/fragrances/thumbs/018.webp",
  "./images/fragrances/thumbs/518.webp",
  "./images/fragrances/thumbs/516.webp",
  "./images/fragrances/thumbs/024.webp",
  "./images/fragrances/thumbs/022.webp",
  "./images/fragrances/thumbs/148.webp",
  "./images/fragrances/thumbs/032.webp",
  "./images/fragrances/thumbs/031.webp",
  "./images/fragrances/thumbs/017.webp",
  "./images/fragrances/thumbs/014.webp",
  "./images/fragrances/thumbs/044.webp",
  "./images/fragrances/thumbs/016.webp",
  "./images/fragrances/thumbs/087.webp",
  "./images/fragrances/thumbs/041.webp",
  "./manifest.webmanifest",
  "./app-icon.svg",
  "./app-icon-192.png",
  "./app-icon-512.png",
  "./MazzardH-Light.woff2",
  "./MazzardH-Regular.woff2",
  "./MazzardH-Medium.woff2",
  "./MazzardH-SemiBold.woff2",
  "./MazzardH-Bold.woff2",
  "./логотип FLUIDE сниний.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.headers.has("range") || url.pathname.endsWith(".mp4")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }

  const networkFirst =
    url.pathname.includes("/images/") ||
    [".css", ".js", ".json", ".webmanifest"].some((extension) => url.pathname.endsWith(extension));
  if (networkFirst) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fresh = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || fresh;
    })
  );
});
