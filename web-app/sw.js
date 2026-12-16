/* Offline Survival Brain — service worker
 * Pre-caches the app shell and survival index so the app opens in Airplane Mode.
 * Also runtime-caches the WebLLM ESM bundle after its first successful load.
 * On devices without WebGPU, caches the vendored wllama CPU runtime on demand
 * so phone CPU chat works offline too. Model weights are cached in browser
 * storage (Cache API for WebLLM, OPFS for wllama).
 */
const VERSION = "offline-survival-v4";
const SHELL_CACHE = VERSION + "-shell";
const RUNTIME_CACHE = VERSION + "-runtime";
// Keep this URL in step with WEBLLM_ESM_URL in app.js.
const WEBLLM_ESM = "https://esm.run/@mlc-ai/web-llm";
// Vendored phone CPU runtime (wllama 4.0.0). Cached only when a no-GPU device asks for it.
const WLLAMA_ASSETS = [
  "./vendor/wllama/index.js",
  "./vendor/wllama/wllama.wasm",
  "./vendor/wllama/wllama-compat.wasm"
];
const PRECACHE_PATHS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "./data/survival-index.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const requests = PRECACHE_PATHS.map((path) => {
      const url = new URL(path, self.location.href).href;
      return new Request(url, { cache: "reload" });
    });
    await cache.addAll(requests);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const oldCaches = keys.filter((key) => key.startsWith("offline-survival-") && key !== SHELL_CACHE && key !== RUNTIME_CACHE);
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

async function cacheWebLLMScript() {
  try {
    const cache = await caches.open(RUNTIME_CACHE);
    if (await cache.match(WEBLLM_ESM)) return;
    const response = await fetch(new Request(WEBLLM_ESM, { mode: "cors", credentials: "omit", cache: "no-cache" }));
    if (response && response.ok) {
      try {
        await cache.put(WEBLLM_ESM, response.clone());
      } catch (error) {
        // If the response cannot be stored under the module URL, keep using the browser HTTP cache.
      }
    }
  } catch (error) {
    // Caching the optional AI library is best-effort; search and manuals are unaffected.
  }
}

async function cachePhoneCpuRuntime() {
  try {
    const cache = await caches.open(RUNTIME_CACHE);
    for (const path of WLLAMA_ASSETS) {
      const url = new URL(path, self.location.href).href;
      if (await cache.match(url)) continue;
      try {
        const response = await fetch(new Request(url, { cache: "reload" }));
        if (!response || !response.ok) continue;
        // Buffer before storing. Some hosts send large compressed WASM bodies
        // without Content-Length, which makes Cache.put() reject a live stream.
        const buffer = await response.arrayBuffer();
        const contentType = path.endsWith(".js")
          ? "text/javascript; charset=utf-8"
          : "application/wasm";
        await cache.put(url, new Response(buffer, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Content-Length": String(buffer.byteLength)
          }
        }));
      } catch (error) {
        // Not fatal: try the next asset; search and manuals are unaffected.
      }
    }
  } catch (error) {
    // Caching the optional phone CPU runtime is best-effort; search and manuals are unaffected.
  }
}

self.addEventListener("message", (event) => {
  if (!event.data) return;
  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (event.data.type === "CACHE_WEBLLM") {
    event.waitUntil(cacheWebLLMScript());
  }
  if (event.data.type === "CACHE_PHONE_CPU") {
    event.waitUntil(cachePhoneCpuRuntime());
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
    event.respondWith((async () => {
      const indexUrl = new URL("./index.html", self.location.href).href;
      const cached = await caches.match(indexUrl);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put(indexUrl, response.clone());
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

  // Same-origin app assets and survival index: cache-first with runtime fill.
  if (url.origin === self.location.origin) {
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

  // WebLLM ESM bundle: cache-first after the first successful online fetch.
  // This lets the optional in-browser AI start offline once it has been loaded once.
  if (url.href === WEBLLM_ESM || (url.hostname === "esm.run" && url.pathname.startsWith("/@mlc-ai/web-llm"))) {
    event.respondWith((async () => {
      const cache = await caches.open(RUNTIME_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && response.ok) {
        try {
          await cache.put(request, response.clone());
        } catch (error) {
          // Not fatal: the browser HTTP cache may still keep the module.
        }
      }
      return response;
    })());
    return;
  }

  // Other cross-origin requests (Hugging Face weights, model libraries, tokenizers)
  // are cached by WebLLM and the browser. Let them pass through unchanged.
});
