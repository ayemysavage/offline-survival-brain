/* Offline Survival Brain — Transformers.js CPU worker
 * Runs the small SmolLM2 model with Transformers.js on ONNX Runtime WebAssembly.
 * A dedicated worker keeps the page responsive while the CPU writes an answer.
 */

const TRANSFORMERS_URL = "./vendor/transformers/transformers.cpu.min.js";
const WASM_URL = new URL("./vendor/transformers/ort-wasm-simd-threaded.wasm", import.meta.url).href;
const WASM_MJS_URL = new URL("./vendor/transformers/ort-wasm-simd-threaded.mjs", import.meta.url).href;
const CACHE_NAME = "osb-transformers-cache";
const MAX_NEW_TOKENS = 128;

let libraryPromise = null;
let generator = null;
let loadedKey = "";
let loadingKey = "";

function describeError(error) {
  if (!error) return "Unknown error";
  const name = error.name && error.name !== "Error" ? `${error.name}: ` : "";
  const message = error.message ? String(error.message) : String(error);
  return `${name}${message}`.slice(0, 300);
}

async function getLibrary() {
  if (!libraryPromise) {
    libraryPromise = import(TRANSFORMERS_URL)
      .then((mod) => {
        mod.env.allowLocalModels = false;
        mod.env.useBrowserCache = true;
        mod.env.cacheKey = CACHE_NAME;
        // The service worker pre-caches the runtime files. Do not store a
        // second copy of the WASM binary in the model cache.
        mod.env.useWasmCache = false;
        mod.env.backends.onnx.wasm.wasmPaths = {
          wasm: WASM_URL,
          mjs: WASM_MJS_URL
        };
        // One thread works without cross-origin isolation and uses less memory
        // and battery, which matters on older phones.
        mod.env.backends.onnx.wasm.numThreads = 1;
        mod.env.backends.onnx.wasm.simd = true;
        mod.env.backends.onnx.wasm.proxy = false;
        return mod;
      })
      .catch((error) => {
        libraryPromise = null;
        throw error;
      });
  }
  return libraryPromise;
}

function makeProgressCallback() {
  let lastPercent = -1;
  let lastSent = 0;
  return (event) => {
    if (!event || event.status !== "progress_total") return;
    const percent = Math.max(0, Math.min(100, Number(event.progress) || 0));
    const rounded = Math.round(percent);
    const now = Date.now();
    if (rounded === lastPercent && now - lastSent < 300) return;
    if (now - lastSent < 120 && rounded < 100) return;
    lastPercent = rounded;
    lastSent = now;
    self.postMessage({
      type: "progress",
      percent,
      loaded: Number(event.loaded) || 0,
      total: Number(event.total) || 0,
      files: event.files || null
    });
  };
}

async function loadModel(message) {
  const key = `${message.modelId}|${message.dtype}`;
  if (generator && loadedKey === key) {
    self.postMessage({ type: "ready", key, alreadyLoaded: true });
    return;
  }
  if (loadingKey === key) return;
  loadingKey = key;
  try {
    if (generator) {
      try {
        await generator.dispose();
      } catch (error) {
        // Disposing is best-effort; the old pipeline can be replaced.
      }
      generator = null;
      loadedKey = "";
    }
    const mod = await getLibrary();
    self.postMessage({ type: "load-start", key });
    const nextGenerator = await mod.pipeline("text-generation", message.modelId, {
      dtype: message.dtype,
      device: "wasm",
      progress_callback: makeProgressCallback()
    });
    generator = nextGenerator;
    loadedKey = key;
    self.postMessage({ type: "ready", key });
  } catch (error) {
    generator = null;
    loadedKey = "";
    self.postMessage({ type: "error", phase: "load", message: describeError(error) });
  } finally {
    loadingKey = "";
  }
}

async function generate(message) {
  const requestId = message.requestId;
  if (!generator) {
    self.postMessage({ type: "error", phase: "generate", requestId, message: "The CPU model is not loaded." });
    return;
  }
  let streamed = "";
  try {
    const mod = await getLibrary();
    const streamer = new mod.TextStreamer(generator.tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (text) => {
        if (!text) return;
        streamed += text;
        self.postMessage({ type: "token", requestId, text });
      }
    });
    const output = await generator(message.messages, {
      max_new_tokens: Math.min(MAX_NEW_TOKENS, Number(message.maxNewTokens) || MAX_NEW_TOKENS),
      do_sample: true,
      temperature: 0.1,
      top_p: 0.85,
      repetition_penalty: 1.15,
      streamer
    });
    const generated = output && output[0] ? output[0].generated_text : "";
    let text = "";
    if (Array.isArray(generated)) {
      const last = generated[generated.length - 1];
      text = last && typeof last.content === "string" ? last.content : "";
    } else if (typeof generated === "string") {
      text = generated;
    }
    if (!text.trim()) text = streamed;
    self.postMessage({ type: "done", requestId, text: text.trim() });
  } catch (error) {
    self.postMessage({ type: "error", phase: "generate", requestId, message: describeError(error) });
  }
}

self.addEventListener("message", (event) => {
  const message = event.data || {};
  if (message.type === "load") {
    loadModel(message);
  } else if (message.type === "generate") {
    generate(message);
  } else if (message.type === "unload") {
    if (generator) {
      generator.dispose().catch(() => {});
      generator = null;
      loadedKey = "";
    }
    self.postMessage({ type: "unloaded" });
  }
});
