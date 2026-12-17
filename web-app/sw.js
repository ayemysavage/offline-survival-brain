/* Offline Survival Brain — service worker
 * Pre-caches the app shell, survival index, and the CPU-only Transformers.js
 * runtime so search and AI run without a network. Model weights are cached in
 * browser storage by Transformers.js ("osb-transformers-cache").
 */
const VERSION = "offline-survival-v6";
const SHELL_CACHE = VERSION + "-shell";
const PRECACHE_REQUIRED = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./ai-worker.js",
  "./data/survival-index.json",
  "./vendor/transformers/transformers.cpu.min.js",
  "./vendor/transformers/ort-wasm-simd-threaded.mjs",
  "./vendor/transformers/ort-wasm-simd-threaded.wasm"
];
const PRECACHE_OPTIONAL = [
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const cachePath = async (path, required) => {
      const url = new URL(path, self.location.href).href;
      try {
        const response = await fetch(new Request(url, { cache: "reload" }));
        if (!response || !response.ok) throw new Error(`HTTP ${response ? response.status : "error"}`);
        // Buffer before caching so large binary files (the WASM runtime) are
        // saved reliably even if the network stream cannot be cloned.
        const body = await response.arrayBuffer();
        await cache.put(url, new Response(body, { status: 200, headers: response.headers }));
      } catch (error) {
        if (required) throw error;
      }
    };
    await Promise.all([
      ...PRECACHE_REQUIRED.map((path) => cachePath(path, true)),
      ...PRECACHE_OPTIONAL.map((path) => cachePath(path, false))
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const oldCaches = keys.filter((key) => key.startsWith("offline-survival-") && key !== SHELL_CACHE);
    const isUpdate = oldCaches.length > 0;
    await Promise.all(oldCaches.map((key) => caches.delete(key)));
    await self.clients.claim();
    if (isUpdate) {
      // An older app version was cached. Reload open tabs once so they run
      // the new app.js right away instead of waiting for another refresh.
      const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      await Promise.all(tabs.map((tab) => {
        if (!tab.url || typeof tab.navigate !== "function") return Promise.resolve();
        return tab.navigate(tab.url).catch(() => {});
      }));
    }
  })());
});

self.addEventListener("message", (event) => {
  if (!event.data) return;
  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function putInShellCache(request, response) {
  if (!response || !response.ok) return;
  try {
    const cache = await caches.open(SHELL_CACHE);
    await cache.put(request, response.clone());
  } catch (error) {
    // Some responses (for example opaque or partial responses) cannot be cached.
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // App navigations: use the cached shell first so reloads work offline.
  if (request.mode === "navigate") {
    const isAppShell = url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
    if (isAppShell) {
      event.respondWith((async () => {
        const indexUrl = new URL("./index.html", self.location.href).href;
        const cached = await caches.match(indexUrl);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const cache = await caches.open(SHELL_CACHE);
            const body = await response.clone().arrayBuffer();
            await cache.put(indexUrl, new Response(body, { status: 200, headers: response.headers }));
          }
          return response;
        } catch (error) {
          return new Response(
            "<!doctype html><meta charset=\"utf-8\"><title>Offline</title><p>Offline Survival Brain is not cached yet. Open it once online or through the local start script.</p>",
            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        }
      })());
      return;
    }
  }

  // Same-origin app assets, worker, runtime, and survival index.
  if (url.origin === self.location.origin) {
    const indexUrl = new URL("./data/survival-index.json", self.location.href).href;
    const indexParsed = new URL(indexUrl);
    const isSurvivalIndex = url.origin === indexParsed.origin && url.pathname === indexParsed.pathname;
    if (isSurvivalIndex) {
      // Network-first for the knowledge base index: online users get new guides
      // on the next open; offline users get the last cached index.
      event.respondWith((async () => {
        try {
          const response = await fetch(request, { cache: "no-store" });
          if (response && response.ok) {
            const body = await response.clone().arrayBuffer();
            const cache = await caches.open(SHELL_CACHE);
            await cache.put(indexUrl, new Response(body, { status: 200, headers: response.headers }));
          }
          return response;
        } catch (error) {
          const cached = await caches.match(indexUrl);
          if (cached) return cached;
          return new Response(JSON.stringify({ error: "Offline and survival index is not cached yet." }), {
            status: 503,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
      })());
      return;
    }

    // Cache-first with runtime fill for the app shell, worker, and runtime files.
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        await putInShellCache(request, response);
        return response;
      } catch (error) {
        return new Response("Offline and not cached.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    })());
    return;
  }

  // Cross-origin model files from Hugging Face are cached by Transformers.js
  // in the "osb-transformers-cache" Cache API store. Let those requests pass
  // through unchanged so the first download can be saved offline.
});
