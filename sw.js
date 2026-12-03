const CACHE_VERSION = "v1.0.1"; // Update ባደረግክ ቁጥር ይህንን ቀይር
const CACHE_NAME = `pediatrics-guideline-${CACHE_VERSION}`;

// በመተግበሪያህ ውስጥ ያሉትን ዋና ፋይሎች እዚህ ዘርዝር
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./version.json"
  // ተጨማሪ ፋይሎች ካሉህ እዚህ ጨምር፣ ለምሳሌ:
  // "./styles.css",
  // "./app.js",
  // "./pediatrics-data.js"
];

// 1. Install: አዲስ Cache መፍጠር እና ፋይሎችን ማስቀመጥ
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS);
    })
  );
  // አዲሱ Service Worker ወዲያውኑ ዝግጁ እንዲሆን ያደርጋል
  self.skipWaiting();
});

// 2. Activate: የድሮ ቨርዥን Cache-ዎችን ማጥፋት
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name.startsWith("pediatrics-guideline-") && name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    })
  );
  // ክፍት የሆኑ ገጾችን ወዲያውኑ ይቆጣጠራል
  self.clients.claim();
});

// 3. Fetch:
// - version.json እና HTML ሲጠየቁ መጀመሪያ ከኔትወርክ (Network First) ለማምጣት ይሞክራል
// - ሌሎች ፋይሎች ከ Cache (Cache First, Network Fallback) ይሰራሉ
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  const isVersionFile = url.pathname.endsWith("/version.json");
  const isHtmlRequest =
    event.request.mode === "navigate" ||
    (event.request.headers.get("accept") || "").includes("text/html");

  if (isVersionFile || isHtmlRequest) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
          return networkResponse;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse;
        }
        const responseClone = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseClone);
        });
        return networkResponse;
      });
    })
  );
});
