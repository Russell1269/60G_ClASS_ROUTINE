/**
 * CLASSROUTINE — Service Worker
 * Uttara University · Class Routine PWA
 * ----------------------------------------------------------
 * Strategy
 *   • Pre-cache: app shell (HTML, CSS, JS, icons, manifest) on install.
 *   • Static assets  → CACHE FIRST (fast + fully offline).
 *   • API calls      → NETWORK FIRST (fresh data, cached fallback offline).
 *   • Navigations    → network, falling back to the cached page then index.html.
 *
 * Bump CACHE_VERSION whenever you change any cached file so clients update.
 */

const CACHE_VERSION = "v9";
const STATIC_CACHE = `uu-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `uu-runtime-${CACHE_VERSION}`;

/* App shell — everything needed for the site to work offline. */
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./weekly.html",
  "./exams.html",
  "./about.html",
  "./home.html",
  "./common.html",
  "./style.css",
  "./script.js",
  "./data.js",
  "./manifest.json",
  "./partials/nav.html",
  "./icons/logo.svg",
];

/* ---------- Install: pre-cache the app shell ---------- */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      // Add files individually so one 404 can't abort the whole install.
      .then((cache) =>
        Promise.allSettled(
          STATIC_ASSETS.map((url) =>
            cache.add(url).catch((err) => console.warn("[SW] skip", url, err)),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

/* ---------- Activate: clean up old caches ---------- */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/* ---------- Helpers ---------- */
const isApiRequest = (request) => {
  const url = new URL(request.url);
  // Treat cross-origin requests and /api/* endpoints as "API".
  return url.pathname.startsWith("/api/") || url.origin !== self.location.origin;
};

const isStaticAsset = (request) => {
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  return /\.(?:css|js|mjs|json|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|eot|html)$/i.test(
    url.pathname,
  ) || url.pathname === "/" || url.pathname.endsWith("/");
};

/** Cache-first: serve from cache, fall back to network (and cache the result). */
async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response && response.ok && request.method === "GET") {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    // Offline and not cached — for navigations fall back to the app shell.
    if (request.mode === "navigate") {
      return (await caches.match("./index.html")) || Response.error();
    }
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

/** Network-first: try the network, fall back to cache when offline. */
async function networkFirst(request, cacheName) {
  try {
    const response = await fetch(request);
    if (response && response.ok && request.method === "GET") {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (request.mode === "navigate") {
      return (await caches.match("./index.html")) || Response.error();
    }
    return new Response(JSON.stringify({ error: "offline" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
}

/* ---------- Fetch router ---------- */
self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only GET requests are cacheable.
  if (request.method !== "GET") return;
  // Skip non-http(s) schemes (e.g. chrome-extension://).
  if (!request.url.startsWith("http")) return;

  if (isApiRequest(request)) {
    event.respondWith(networkFirst(request, RUNTIME_CACHE));
    return;
  }

  if (isStaticAsset(request)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Everything else (e.g. third-party fonts/CSS) → network-first with cache fallback.
  event.respondWith(networkFirst(request, RUNTIME_CACHE));
});
