/* Offline Survival Brain — service worker
 * Pre-caches the app shell, full index, and per-category index files so
 * search, manual reading, and low-memory mode work without a network.
 * There is no AI runtime or model cache.
 */
const VERSION = "offline-survival-v16";
const SHELL_CACHE = VERSION + "-shell";
const PRECACHE_REQUIRED = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./data/survival-index.json",
  "./data/index-manifest.json"
];
const PRECACHE_OPTIONAL = [
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./lang/index.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const cachePath = async (path, required) => {
      const url = new URL(path, self.location.href).href;
      try {
        const response = await fetch(new Request(url, { cache: "reload" }));
        if (!response || !response.ok) throw new Error(`HTTP ${response ? response.status : "error"}`);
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

    // Cache every category file for low-memory mode. Failures are non-fatal
    // here because the full index is already cached; the files fill at runtime.
    try {
      const manifestUrl = new URL("./data/index-manifest.json", self.location.href).href;
      const manifestResponse = await cache.match(manifestUrl);
      if (manifestResponse) {
        const manifest = await manifestResponse.json();
        if (manifest && Array.isArray(manifest.categories)) {
          await Promise.all(manifest.categories.map((category) => {
            const file = category.file || `categories/${category.id}.json`;
            return cachePath(`./data/${file}`, false);
          }));
        }
      }
    } catch (error) {
      // Category files can still be cached at runtime.
    }

    // Cache installed language packs listed by the optional language registry.
    try {
      const languageUrl = new URL("./lang/index.json", self.location.href).href;
      const languageResponse = await cache.match(languageUrl);
      if (languageResponse) {
        const registry = await languageResponse.json();
        if (registry && Array.isArray(registry.languages)) {
          await Promise.all(registry.languages.filter((language) => language.index).map((language) => {
            return cachePath(`./lang/${language.code}/${language.index}`, false);
          }));
        }
      }
    } catch (error) {
      // Language packs are optional.
    }

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const oldCaches = keys.filter((key) => key.startsWith("offline-survival-") && key !== SHELL_CACHE);
    await Promise.all(oldCaches.map((key) => caches.delete(key)));
    // Remove the old AI model cache if an earlier version saved one.
    await caches.delete("osb-transformers-cache").catch(() => {});
    // Take control of open pages without forcing a navigation. Open tabs keep
    // their loaded page; the next refresh uses the new cache.
    await self.clients.claim();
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

  // Same-origin app assets, indexes, categories, and language packs.
  if (url.origin === self.location.origin) {
    const dataBase = new URL("./data/", self.location.href).pathname;
    const isDataJson = url.pathname.startsWith(dataBase) && url.pathname.endsWith(".json");
    if (isDataJson) {
      // Network-first for JSON data: online users get new guides on the next
      // open; offline users get the last cached index, manifest, or category.
      event.respondWith((async () => {
        try {
          const response = await fetch(request, { cache: "no-store" });
          if (response && response.ok) {
            const body = await response.clone().arrayBuffer();
            const cache = await caches.open(SHELL_CACHE);
            await cache.put(request, new Response(body, { status: 200, headers: response.headers }));
          }
          return response;
        } catch (error) {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response(JSON.stringify({ error: "Offline and this data file is not cached yet." }), {
            status: 503,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
      })());
      return;
    }

    // Cache-first with runtime fill for the app shell files, icons, and language files.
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
  }
});
