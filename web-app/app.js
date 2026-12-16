/* Offline Survival Brain — standalone offline PWA logic
 * Zero backend. Keyword search works with no AI, no GPU, and no network.
 * Optional in-browser AI:
 * - With WebGPU: @mlc-ai/web-llm loads via ESM only when needed.
 * - Without WebGPU (for example iPhone Safari): wllama runs a small GGUF
 *   model on the phone CPU with WASM. No GPU is needed.
 */

// Current WebLLM (0.2.86+) includes the upstream fix for the shape-cache
// disposal bug (mlc-ai/web-llm#844). If the engine still stops, for example
// after a phone suspends the tab, answerQuestion shows direct manual excerpts and
// asks for a page reload before trying the local AI again.
const WEBLLM_ESM_URL = "https://esm.run/@mlc-ai/web-llm";
const WLLAMA_ESM_URL = "./vendor/wllama/index.js";
const SMOL_CHAT_TEMPLATE = "{% for message in messages %}{{'<|im_start|>' + message['role'] + '\\n' + message['content'] + '<|im_end|>' + '\\n'}}{% endfor %}{% if add_generation_prompt %}{{ '<|im_start|>assistant\\n' }}{% endif %}";
const CPU_CONTEXT_SIZE = 2048;
const INSUFFICIENT_TEXT = "INSUFFICIENT DATA IN SURVIVAL DATABASE — DO NOT GUESS";
const THINKING_TEXT = "Searching the survival index and writing an answer…";
const CPU_THINKING_TEXT = "Phone CPU is reading the manual excerpts and writing an answer… (no GPU; this can take 30–90 seconds.)";
const STORAGE_KEYS = {
  searchOnly: "osb.searchOnly",
  tier: "osb.selectedTier",
  cpuTier: "osb.selectedCpuTier",
  cachedByTier: "osb.cachedByTier"
};

const MODEL_TIERS = {
  small: {
    key: "small",
    name: "SmolLM2 360M",
    base: "SmolLM2-360M-Instruct",
    idF16: "SmolLM2-360M-Instruct-q4f16_1-MLC",
    idF32: "SmolLM2-360M-Instruct-q4f32_1-MLC",
    vramF16: 376.06,
    vramF32: 579.61,
    label: "SmolLM2 360M — phone default · ~376 MB"
  },
  balanced: {
    key: "balanced",
    name: "Qwen2.5 0.5B",
    base: "Qwen2.5-0.5B-Instruct",
    idF16: "Qwen2.5-0.5B-Instruct-q4f16_1-MLC",
    idF32: "Qwen2.5-0.5B-Instruct-q4f32_1-MLC",
    vramF16: 944.62,
    vramF32: 1060.2,
    label: "Qwen2.5 0.5B — laptop default · ~945 MB"
  },
  quality: {
    key: "quality",
    name: "Llama 3.2 1B",
    base: "Llama-3.2-1B-Instruct",
    idF16: "Llama-3.2-1B-Instruct-q4f16_1-MLC",
    idF32: "Llama-3.2-1B-Instruct-q4f32_1-MLC",
    vramF16: 879.04,
    vramF32: 1128.82,
    label: "Llama 3.2 1B — higher quality · ~879 MB"
  }
};

// Phone CPU tiers use wllama (WASM) on devices without WebGPU, such as iPhone
// Safari. Small quantized GGUF files keep memory use low enough for mobile tabs.
const CPU_TIERS = {
  cpu360: {
    key: "cpu360",
    name: "SmolLM2 360M",
    file: "SmolLM2-360M-Instruct-Q4_K_M.gguf",
    url: "https://huggingface.co/bartowski/SmolLM2-360M-Instruct-GGUF/resolve/main/SmolLM2-360M-Instruct-Q4_K_M.gguf",
    sizeMB: 271,
    label: "SmolLM2 360M — phone CPU (no GPU) · ~271 MB"
  }
};
const ALL_TIERS = { ...MODEL_TIERS, ...CPU_TIERS };

const SEARCH_STOPWORDS = new Set([
  "a", "an", "and", "any", "are", "as", "at", "be", "been", "before", "being", "between",
  "both", "but", "by", "can", "could", "did", "do", "does", "doing", "for", "from", "had",
  "has", "have", "having", "he", "her", "here", "hers", "him", "his", "how", "i", "if", "in",
  "into", "is", "it", "its", "just", "me", "more", "most", "my", "need", "needs", "no", "not",
  "now", "of", "on", "once", "only", "or", "other", "our", "out", "over", "own", "please",
  "same", "she", "should", "so", "some", "such", "tell", "than", "that", "the", "their",
  "theirs", "them", "then", "there", "these", "they", "this", "those", "through", "to", "too",
  "under", "until", "up", "very", "was", "we", "were", "what", "when", "where", "which",
  "while", "who", "whom", "why", "will", "with", "without", "would", "you", "your", "yours",
  "about", "after", "again", "all", "because", "should", "must", "might", "may", "get", "gets"
]);

// Plain-language synonyms for search and retrieval. Each group links everyday
// words to the terms used in the manuals, for example hungry -> food, eat.
// Expansion terms get a lower score than the user's exact words.
const QUERY_TERM_GROUPS = [
  ["bleed", "bleeding", "bleeds", "blood", "hemorrhage", "wound", "wounds", "cut", "cuts", "laceration", "tourniquet", "bandage", "dressing", "pressure"],
  ["eat", "eats", "eating", "ate", "eaten", "food", "foods", "meal", "meals", "hungry", "hunger", "starving", "starvation", "ration", "rations", "forage", "foraging", "nutrition", "cook", "cooking", "wild", "fishing", "fish", "traps", "trapping", "trap", "snares", "snare", "insects", "insect", "acorns", "acorn", "cattails", "edible", "plants", "plant", "roots", "berries", "hunting", "hunt", "game"],
  ["water", "drink", "drinks", "drinking", "thirst", "thirsty", "dehydration", "dehydrated", "hydrate", "hydration", "boil", "boiling", "purify", "purifying", "purification", "filter", "filtration", "disinfect", "disinfection", "bleach"],
  ["fire", "fires", "burn", "burns", "burning", "scald", "scalds", "smoke", "flame", "flames", "stove", "stoves", "campfire"],
  ["cold", "freezing", "hypothermia", "frostbite", "frozen", "shelter", "warm", "warmth", "blanket", "blankets", "fire", "dry", "wet", "clothes", "shivering", "wind", "rain", "snow", "insulation", "sleeping"],
  ["heat", "hot", "heatstroke", "overheating", "sunburn", "cooling", "cool"],
  ["smoke", "carbon", "monoxide", "fumes", "fume", "co", "ventilation", "ventilate", "generator", "generators", "detector"],
  ["sick", "sickness", "ill", "illness", "vomit", "vomiting", "diarrhea", "fever", "infect", "infected", "infection", "infections", "disease", "poison", "poisoning", "poisoned", "nausea"],
  ["hurt", "injured", "injury", "injuries", "pain", "fracture", "broken", "sprain"],
  ["breathe", "breathing", "breath", "airway", "choking", "cpr", "rescue", "respiration"],
  ["snake", "snakebite", "snakes", "bite", "bites", "bitten", "spider", "scorpion", "rabies", "animal", "animals"],
  ["power", "electricity", "electric", "solar", "battery", "batteries", "charger", "charge", "charging", "grid", "blackout"],
  ["toilet", "latrine", "pee", "poop", "urine", "feces", "sanitation", "hygiene", "soap", "wash", "washing", "handwashing", "disposal"],
  ["signal", "signaling", "signalling", "sos", "radio", "communication", "communications", "help", "emergency", "evacuate", "evacuation"],
  ["baby", "babies", "infant", "infants", "child", "children", "kid", "kids", "breastfeeding", "formula", "pregnancy", "pregnant"],
  ["lost", "afraid", "scared", "stress", "panic", "anxiety", "fear", "grief", "shock", "calm"],
  ["outside", "outdoors", "outdoor", "wilderness", "wild", "woods", "forest", "camping", "camp", "exposure", "weather"]
];

const state = {
  index: null,
  manualById: new Map(),
  chunksByManual: new Map(),
  searchChunks: [],
  query: "",
  activeCategory: "all",
  isMobile: false,
  searchOnly: false,
  gpuChecked: false,
  webgpu: { available: false, supportsF16: false, error: "" },
  webllm: null,
  webllmPromise: null,
  webllmError: "",
  engine: null,
  loadedModelId: null,
  loadedTier: null,
  loadingModel: false,
  loadPromise: null,
  generating: false,
  busy: false,
  aiNeedsReload: false,
  selectedTier: "balanced",
  selectedCpuTier: "cpu360",
  cachedByTier: {},
  wllamaModule: null,
  wllamaPromise: null,
  modelResolution: null,
  modelListVerification: null,
  lastFocused: null,
  backgroundPreflightStarted: false
};

const els = {};

function byId(id) {
  return document.getElementById(id);
}

function cacheElements() {
  els.badgeSw = byId("badge-sw");
  els.statusSw = byId("status-sw");
  els.badgeGpu = byId("badge-gpu");
  els.statusGpu = byId("status-gpu");
  els.badgeModel = byId("badge-model");
  els.statusModel = byId("status-model");
  els.banner = byId("banner");
  els.bannerText = byId("banner-text");
  els.bannerClose = byId("banner-close");
  els.searchOnlyToggle = byId("search-only-toggle");
  els.modeStrip = document.querySelector(".mode-strip");
  els.modeHint = byId("mode-hint");
  els.batteryHint = byId("battery-hint");
  els.searchInput = byId("search-input");
  els.searchClear = byId("search-clear");
  els.searchSpeed = byId("search-speed");
  els.categoryPills = byId("category-pills");
  els.searchMeta = byId("search-meta");
  els.searchResults = byId("search-results");
  els.searchEmpty = byId("search-empty");
  els.indexError = byId("index-error");
  els.aiEyebrow = byId("ai-eyebrow");
  els.aiReadyPill = byId("ai-ready-pill");
  els.aiFallbackNote = byId("ai-fallback-note");
  els.modelSelect = byId("model-select");
  els.modelInfo = byId("model-info");
  els.cacheModelBtn = byId("cache-model-btn");
  els.progressWrap = byId("progress-wrap");
  els.progressLabel = byId("progress-label");
  els.progressPercent = byId("progress-percent");
  els.modelProgress = byId("model-progress");
  els.progressDetail = byId("progress-detail");
  els.modelCacheNote = byId("model-cache-note");
  els.quickPrompts = byId("quick-prompts");
  els.chatLog = byId("chat-log");
  els.chatForm = byId("chat-form");
  els.chatInput = byId("chat-input");
  els.chatSendBtn = byId("chat-send-btn");
  els.chatHint = byId("chat-hint");
  els.footerStorage = byId("footer-storage");
  els.manualModal = byId("manual-modal");
  els.manualModalCategory = byId("manual-modal-category");
  els.manualModalTitle = byId("manual-modal-title");
  els.manualModalMeta = byId("manual-modal-meta");
  els.manualModalClose = byId("manual-modal-close");
  els.manualModalWarnings = byId("manual-modal-warnings");
  els.manualModalContent = byId("manual-modal-content");
  els.srAnnounce = byId("sr-announce");
}

/* ---------- Small utilities ---------- */

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return char;
    }
  });
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function safeGetStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function safeSetStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    // Private mode or full storage: preferences simply do not persist.
  }
}

function describeError(error) {
  if (!error) return "Unknown error";
  if (typeof error === "string") return error.slice(0, 240);
  if (error.message) return String(error.message).slice(0, 240);
  return String(error).slice(0, 240);
}

function isAbortError(error) {
  const name = String((error && error.name) || "");
  const message = String((error && error.message) || error || "").toLowerCase();
  return name === "AbortError" || message.includes("abort") || message.includes("interrupt");
}

function isGpuSessionError(error) {
  const text = String((error && error.message) || error || "").toLowerCase();
  return /disposed|device.*lost|device.*hung|compatible gpu|requestadapter|requestdevice|gpu.*(lost|hang|fail)|no adapter/.test(text);
}

function friendlyAiError(error) {
  const text = String((error && error.message) || error || "").toLowerCase();
  if (/compatible gpu|requestadapter|requestdevice|no adapter/.test(text)) return "WebGPU could not start on this device.";
  if (/disposed|device.*lost|device.*hung/.test(text)) return "The graphics device stopped responding.";
  return `The local AI hit an error (${describeError(error)}).`;
}

function friendlyCpuError(error) {
  const text = String((error && error.message) || error || "").toLowerCase();
  if (/quota|storage|opfs|space/.test(text)) return "This browser does not have enough free storage for the phone CPU model";
  if (/403|404|fetch|network|load failed|download/.test(text)) return "The phone CPU model could not be downloaded; connect to the internet once and try again";
  if (/memory|out of bounds|alloc|oom/.test(text)) return "The phone CPU model ran out of memory in this browser";
  return `The phone CPU model hit an error (${describeError(error)})`;
}

function announce(message) {
  if (!els.srAnnounce) return;
  els.srAnnounce.textContent = "";
  window.setTimeout(() => {
    els.srAnnounce.textContent = message;
  }, 30);
}

function detectMobile() {
  const ua = navigator.userAgent || "";
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini/i.test(ua);
  const iPadDesktopUa = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
  return mobileUa || iPadDesktopUa;
}

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text) {
  const tokens = normalizeText(text).match(/[a-z0-9]+/g) || [];
  return tokens.filter((token) => token.length >= 2 && !SEARCH_STOPWORDS.has(token));
}

function stemToken(token) {
  let word = token;
  if (word.length > 4 && word.endsWith("ies")) {
    word = `${word.slice(0, -3)}y`;
  } else if (word.length > 3 && word.endsWith("s") && !/(ss|us|is)$/.test(word)) {
    word = word.slice(0, -1);
  }
  if (word.length > 5 && word.endsWith("ing")) {
    word = word.slice(0, -3);
    if (/([bcdfghjklmnpqrstvwxyz])\1$/.test(word)) word = word.slice(0, -1);
  } else if (word.length > 4 && word.endsWith("ed") && !word.endsWith("eed")) {
    word = word.slice(0, -2);
    if (/([bcdfghjklmnpqrstvwxyz])\1$/.test(word)) word = word.slice(0, -1);
  } else if (word.length > 5 && word.endsWith("ion")) {
    // infected / infection -> infect
    word = word.slice(0, -3);
  }
  return word;
}

function tokenKeys(token) {
  const stem = stemToken(token);
  const keys = new Set([stem]);
  // Lets "fire" match "firing": firing -> fir -> fire.
  if (stem.length >= 3 && !stem.endsWith("e")) keys.add(`${stem}e`);
  return keys;
}

function collectTokenKeys(text) {
  const keys = new Set();
  tokenize(text).forEach((token) => {
    tokenKeys(token).forEach((key) => keys.add(key));
  });
  return keys;
}

function collectTokenCounts(text) {
  const counts = new Map();
  tokenize(text).forEach((token) => {
    tokenKeys(token).forEach((key) => counts.set(key, (counts.get(key) || 0) + 1));
  });
  return counts;
}

function keysOverlap(a, b) {
  for (const key of a) {
    if (b.has(key)) return true;
  }
  return false;
}

function buildQueryInfo(query) {
  const tokens = tokenize(query);
  const seen = new Map();
  tokens.forEach((token) => {
    if (!seen.has(token)) seen.set(token, { term: token, weight: 1, original: true });
  });
  tokens.forEach((token) => {
    const keys = tokenKeys(token);
    QUERY_TERM_GROUPS.forEach((group) => {
      if (!group.some((term) => keysOverlap(tokenKeys(term), keys))) return;
      group.forEach((term) => {
        if (!seen.has(term)) seen.set(term, { term, weight: 0.45, original: false });
      });
    });
  });
  const terms = Array.from(seen.values());
  const phrase = normalizeText(query);
  const phraseRegex = tokens.length > 1 && phrase.includes(" ")
    ? new RegExp(`\\b${escapeRegExp(phrase)}\\b`, "i")
    : null;
  return {
    tokens,
    terms,
    expansionTerms: terms.filter((entry) => !entry.original).map((entry) => entry.term),
    phraseRegex
  };
}

function formatMB(value) {
  const number = Number(value);
  return Number.isFinite(number) ? `${Math.round(number)} MB` : "size unknown";
}

/* ---------- Model tier helpers ---------- */

function cpuModeActive() {
  return state.gpuChecked && !state.webgpu.available;
}

function tiersForMode() {
  return cpuModeActive() ? CPU_TIERS : MODEL_TIERS;
}

function currentTierKey() {
  return cpuModeActive() ? state.selectedCpuTier : state.selectedTier;
}

function cachedModelForTier(tierKey) {
  return state.cachedByTier[tierKey] || "";
}

/* ---------- Badges, banner, mode ---------- */

function setBadge(which, value, stateName) {
  const map = {
    sw: [els.badgeSw, els.statusSw],
    gpu: [els.badgeGpu, els.statusGpu],
    model: [els.badgeModel, els.statusModel]
  };
  const pair = map[which];
  if (!pair || !pair[0] || !pair[1]) return;
  pair[0].dataset.state = stateName;
  pair[1].textContent = value;
}

function setModelBadgeFromState() {
  const cached = Boolean(state.cachedByTier[currentTierKey()]);
  setBadge("model", cached ? "Cached" : "Not Downloaded", cached ? "ok" : "warn");
}

function showBanner(message, tone) {
  els.bannerText.textContent = message;
  els.banner.dataset.tone = tone || "warn";
  els.banner.hidden = false;
}

function hideBanner() {
  els.banner.hidden = true;
}

function applySearchOnly(enabled, options) {
  const opts = options || {};
  state.searchOnly = Boolean(enabled);
  els.searchOnlyToggle.checked = state.searchOnly;
  els.modeStrip.classList.toggle("is-active", state.searchOnly);
  els.modeHint.textContent = state.searchOnly
    ? "ON — AI inference is disabled to save battery. Keyword search stays instant; chat shows manual matches instead."
    : "OFF — AI is allowed when available. Keyword search is always instant.";
  if (opts.persist !== false) {
    safeSetStorage(STORAGE_KEYS.searchOnly, state.searchOnly ? "1" : "0");
  }
  if (state.searchOnly && state.generating) {
    try {
      if (state.engine && typeof state.engine.interruptGenerate === "function") {
        state.engine.interruptGenerate().catch(() => {});
      }
    } catch (error) {
      // Interrupt is best-effort; the stream loop also checks searchOnly.
    }
  }
  updateModelControls();
  updateChatModeUI();
  if (!state.searchOnly && opts.persist !== false) {
    maybeBackgroundPreflight();
  }
  announce(state.searchOnly ? "Search-only mode on. AI inference is disabled." : "Search-only mode off. AI is allowed when available.");
}

/* ---------- Index loading and search ---------- */

async function loadIndex() {
  try {
    const response = await fetch("./data/survival-index.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!data || !Array.isArray(data.manuals) || !Array.isArray(data.chunks)) {
      throw new Error("survival-index.json has an unexpected format");
    }

    state.index = data;
    state.manualById = new Map();
    state.chunksByManual = new Map();
    data.manuals.forEach((manual) => {
      state.manualById.set(manual.id, manual);
      state.chunksByManual.set(manual.id, []);
    });

    state.searchChunks = data.chunks.map((chunk, order) => {
      if (!state.chunksByManual.has(chunk.manual_id)) {
        state.chunksByManual.set(chunk.manual_id, []);
      }
      state.chunksByManual.get(chunk.manual_id).push(chunk);
      return {
        ...chunk,
        _order: order,
        _manual: state.manualById.get(chunk.manual_id) || null,
        _titleLower: normalizeText(chunk.manual_title || ""),
        _sectionLower: normalizeText(chunk.section || ""),
        _textLower: normalizeText(chunk.text || ""),
        _titleKeys: collectTokenKeys(chunk.manual_title || ""),
        _sectionKeys: collectTokenKeys(chunk.section || ""),
        _keywordKeys: collectTokenKeys(Array.isArray(chunk.keywords) ? chunk.keywords.join(" ") : ""),
        _textKeyCounts: collectTokenCounts(chunk.text || "")
      };
    });

    const manualCount = data.manual_count || data.manuals.length;
    const chunkCount = data.chunk_count || data.chunks.length;
    els.searchInput.placeholder = `Search ${manualCount} manuals: bleeding, bleach drops, snakebite…`;
    els.footerStorage.textContent = `Index: ${manualCount} manuals · ${chunkCount} chunks · ${data.categories.length} categories. Runs fully in your browser.`;
    els.searchSpeed.textContent = "Index ready";
    els.searchSpeed.className = "pill pill-green";
    els.indexError.hidden = true;
    renderCategoryPills();
    runSearch();
  } catch (error) {
    showIndexError(error);
  }
}

function showIndexError(error) {
  els.searchResults.innerHTML = "";
  els.searchEmpty.hidden = true;
  els.indexError.hidden = false;
  els.indexError.textContent = `Could not load data/survival-index.json (${describeError(error)}). If you opened index.html directly from a folder, start the local server with start-mac.command on macOS or start-windows.bat on Windows, or open the GitHub Pages URL. Browsers block local file requests.`;
  els.searchMeta.textContent = "Survival index unavailable.";
  els.searchSpeed.textContent = "Index error";
  els.searchSpeed.className = "pill pill-red";
}

function renderCategoryPills() {
  if (!state.index) return;
  els.categoryPills.innerHTML = "";
  const makePill = (id, label) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pill-btn";
    button.dataset.category = id;
    button.textContent = label;
    button.setAttribute("aria-pressed", String(state.activeCategory === id));
    els.categoryPills.appendChild(button);
  };
  makePill("all", `All (${state.index.manual_count || state.index.manuals.length})`);
  state.index.categories.forEach((category) => {
    makePill(category.id, `${category.name} (${category.guide_count})`);
  });
}

function scoreChunk(chunk, queryInfo) {
  if (!queryInfo.terms.length) return { score: 0, originalHits: 0 };
  let score = 0;
  let originalHits = 0;
  let matchedOriginals = 0;

  for (const entry of queryInfo.terms) {
    const keys = tokenKeys(entry.term);
    let hit = 0;
    if (keysOverlap(keys, chunk._titleKeys)) hit += 6;
    if (keysOverlap(keys, chunk._sectionKeys)) hit += 3;
    if (keysOverlap(keys, chunk._keywordKeys)) hit += 2;

    let textHits = 0;
    for (const key of keys) textHits += chunk._textKeyCounts.get(key) || 0;
    if (textHits > 0) hit += Math.min(textHits, 6);
    if (!hit) continue;

    score += hit * entry.weight;
    if (entry.original) {
      originalHits += 1;
      matchedOriginals += 1;
    }
  }

  score += matchedOriginals * matchedOriginals * 2;
  if (queryInfo.tokens.length && matchedOriginals === queryInfo.tokens.length) score += 8;
  if (queryInfo.phraseRegex) {
    if (queryInfo.phraseRegex.test(chunk._titleLower)) score += 8;
    if (queryInfo.phraseRegex.test(chunk._sectionLower)) score += 4;
    if (queryInfo.phraseRegex.test(chunk._textLower)) score += 3;
  }
  return { score, originalHits };
}

function retrieveChunks(query, limit) {
  const max = typeof limit === "number" ? limit : 3;
  const queryInfo = buildQueryInfo(query);
  if (!queryInfo.tokens.length || !state.searchChunks.length) return [];
  const hits = [];
  for (const chunk of state.searchChunks) {
    const result = scoreChunk(chunk, queryInfo);
    if (result.score > 0) hits.push({ chunk, score: result.score, originalHits: result.originalHits });
  }
  if (!hits.length) return [];

  // Exact-word hits keep a small edge, but strong synonym matches can still
  // enter the top results. This keeps natural questions such as "what can I
  // do for warmth" from being limited to chunks that contain the noun "warmth".
  const expansionFactor = 0.85;
  hits.forEach((hit) => {
    hit.rankScore = hit.originalHits > 0 ? hit.score : hit.score * expansionFactor;
  });
  hits.sort((a, b) => {
    return (b.rankScore - a.rankScore) || (b.originalHits - a.originalHits) || (a.chunk._order - b.chunk._order);
  });
  const topScore = hits[0].rankScore;
  const selected = hits.filter((hit) => hit.rankScore >= topScore * 0.22).slice(0, max);
  return selected.map((hit) => ({ ...hit.chunk, _score: Math.round(hit.rankScore * 10) / 10 }));
}

function pickTopPair(chunks) {
  if (chunks.length <= 2) return chunks.slice(0, 2);
  const top = chunks[0];
  const sameManual = chunks.slice(1).filter((chunk) => chunk.manual_id === top.manual_id);
  const actionChunk = sameManual.find((chunk) => /^do this now$/i.test(String(chunk.section || "").trim()))
    || sameManual.find((chunk) => /\bdo this now\b/i.test(String(chunk.section || "")));
  return [top, actionChunk || chunks[1]];
}

function retrieveAgentChunks(query) {
  const hits = retrieveChunks(query, 3);
  if (hits.length <= 2) return hits;
  // Mobile and devices without shader-f16 have less GPU headroom or use the
  // heavier q4f32 path. Send two chunks instead of three to reduce prefill work.
  if (!state.isMobile && state.webgpu.supportsF16) return hits;
  return pickTopPair(hits);
}

function termPattern(tokens) {
  const unique = Array.from(new Set(tokens
    .map((token) => String(token || "").toLowerCase().trim())
    .filter((token) => token.length > 0)))
    .sort((a, b) => b.length - a.length);
  if (!unique.length) return "";
  return unique.map((term) => `${escapeRegExp(term)}(?:s|es|d|ed|ing|en|er|ers)?`).join("|");
}

function highlightSafe(text, tokens) {
  const escaped = escapeHtml(text);
  const pattern = termPattern(tokens);
  if (!pattern) return escaped;
  const regex = new RegExp(`\\b(${pattern})\\b`, "gi");
  return escaped.replace(regex, "<mark>$1</mark>");
}

function findTermIndex(text, tokens) {
  const pattern = termPattern(tokens);
  if (!pattern) return -1;
  const regex = new RegExp(`\\b(?:${pattern})\\b`, "i");
  const match = regex.exec(text);
  return match ? match.index : -1;
}

function makeSnippet(text, tokens, extraTerms) {
  const clean = String(text || "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/\s+/g, " ")
    .trim();
  let usedTerms = tokens || [];
  let position = findTermIndex(clean, usedTerms);
  if (position === -1 && extraTerms && extraTerms.length) {
    usedTerms = extraTerms;
    position = findTermIndex(clean, usedTerms);
  }
  let start = 0;
  if (position > 70) start = position - 70;
  const end = Math.min(clean.length, start + 260);
  let snippet = clean.slice(start, end);
  if (start > 0) snippet = `…${snippet}`;
  if (end < clean.length) snippet = `${snippet}…`;
  return { text: snippet, html: highlightSafe(snippet, usedTerms) };
}

function makeResultCard(manual, options) {
  const opts = options || {};
  const card = document.createElement("button");
  card.type = "button";
  card.className = "result-card";
  card.dataset.manualId = manual.id;

  const meta = document.createElement("span");
  meta.className = "result-meta";
  const category = document.createElement("span");
  category.className = "result-category";
  category.textContent = manual.category_name || manual.category;
  meta.appendChild(category);

  if (opts.chunk) {
    const sectionTag = document.createElement("span");
    sectionTag.textContent = opts.chunk.section || "Manual section";
    meta.appendChild(sectionTag);
  }

  const title = document.createElement("span");
  title.className = "result-title";
  title.textContent = manual.title;

  card.append(meta, title);

  if (opts.chunk) {
    const snippet = document.createElement("span");
    snippet.className = "result-snippet";
    const made = makeSnippet(opts.chunk.text, opts.tokens || [], opts.extraTerms || []);
    snippet.innerHTML = made.html;
    card.appendChild(snippet);
  }

  if (manual.warnings && manual.warnings.length) {
    const warning = document.createElement("span");
    warning.className = "result-warning";
    const first = manual.warnings[0];
    warning.textContent = `Warning: ${first.length > 170 ? `${first.slice(0, 167)}…` : first}`;
    card.appendChild(warning);
  }

  const foot = document.createElement("span");
  foot.className = "result-foot";
  if (opts.chunk) {
    const updated = manual.updated ? ` · reviewed ${manual.updated}` : "";
    foot.textContent = `Tap to read the full manual${updated}`;
  } else {
    const warnings = manual.warnings && manual.warnings.length ? `${manual.warnings.length} danger sign${manual.warnings.length === 1 ? "" : "s"}` : "No listed danger signs";
    const updated = manual.updated ? ` · reviewed ${manual.updated}` : "";
    foot.textContent = `${manual.chunk_count || 1} section${manual.chunk_count === 1 ? "" : "s"} · ${warnings}${updated}`;
  }
  card.appendChild(foot);
  return card;
}

function runSearch() {
  if (!state.index) return;
  const query = state.query.trim();
  const queryInfo = buildQueryInfo(query);
  const tokens = queryInfo.tokens;
  const started = performance.now();
  let scored = [];

  if (query && tokens.length) {
    for (const chunk of state.searchChunks) {
      if (state.activeCategory !== "all" && chunk.category !== state.activeCategory) continue;
      const result = scoreChunk(chunk, queryInfo);
      if (result.score > 0) scored.push({ chunk, score: result.score });
    }
    scored.sort((a, b) => (b.score - a.score) || (a.chunk._order - b.chunk._order));
  }
  const elapsed = performance.now() - started;

  els.searchResults.innerHTML = "";
  els.indexError.hidden = true;

  if (!query) {
    renderBrowseResults();
    return;
  }

  if (!tokens.length) {
    els.searchEmpty.hidden = false;
    els.searchEmpty.textContent = "Type a keyword to search the manuals, such as bleeding, bleach, fire, snakebite, or CPR.";
    els.searchMeta.textContent = "No searchable keywords in the query.";
    els.searchSpeed.textContent = "—";
    els.searchSpeed.className = "pill pill-amber";
    return;
  }

  const activeCategory = state.activeCategory === "all"
    ? null
    : state.index.categories.find((category) => category.id === state.activeCategory);
  const categoryLabel = activeCategory ? ` in ${activeCategory.name}` : "";
  const display = scored.slice(0, 50);
  const total = scored.length;
  const ms = elapsed.toFixed(2);

  els.searchSpeed.textContent = `${ms} ms`;
  els.searchSpeed.className = elapsed < 10 ? "pill pill-green" : "pill pill-amber";
  els.searchMeta.textContent = total
    ? `${total} match${total === 1 ? "" : "es"} for “${query}”${categoryLabel} · search ${ms} ms${total > display.length ? ` · showing top ${display.length}` : ""}`
    : `No matches for “${query}”${categoryLabel} · search ${ms} ms`;

  if (!total) {
    els.searchEmpty.hidden = false;
    els.searchEmpty.textContent = `No manual sections matched “${query}”. Try fewer or simpler words, for example “bleeding”, “bleach”, “water”, “fire”, or “CPR”.`;
    return;
  }

  els.searchEmpty.hidden = true;
  const fragment = document.createDocumentFragment();
  for (const item of display) {
    const manual = item.chunk._manual;
    if (!manual) continue;
    fragment.appendChild(makeResultCard(manual, { chunk: item.chunk, tokens, extraTerms: queryInfo.expansionTerms }));
  }
  els.searchResults.appendChild(fragment);
}

function renderBrowseResults() {
  els.searchEmpty.hidden = true;
  const activeCategory = state.activeCategory === "all"
    ? null
    : state.index.categories.find((category) => category.id === state.activeCategory);
  const manuals = state.index.manuals.filter((manual) => state.activeCategory === "all" || manual.category === state.activeCategory);
  const label = activeCategory ? activeCategory.name : "all categories";
  els.searchMeta.textContent = `${manuals.length} manual${manuals.length === 1 ? "" : "s"} in ${label} · tap any manual to read it offline`;
  els.searchSpeed.textContent = "Index ready";
  els.searchSpeed.className = "pill pill-green";

  const fragment = document.createDocumentFragment();
  manuals.forEach((manual) => {
    fragment.appendChild(makeResultCard(manual));
  });
  els.searchResults.appendChild(fragment);
}

/* ---------- Manual reader ---------- */

function renderInlineMarkdown(text) {
  let html = escapeHtml(text);
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  html = html.replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  return html;
}

function renderMarkdown(markdown) {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let paragraph = [];
  let listType = null;
  let listItems = [];
  let orderedStart = null;
  let tableRows = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    out.push(`<p>${renderInlineMarkdown(paragraph.join(" "))}</p>`);
    paragraph = [];
  };

  const flushList = () => {
    if (listType && listItems.length) {
      const startAttr = listType === "ol" && orderedStart && orderedStart !== 1 ? ` start="${orderedStart}"` : "";
      out.push(`<${listType}${startAttr}>${listItems.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join("")}</${listType}>`);
    }
    listType = null;
    listItems = [];
    orderedStart = null;
  };

  const flushTable = () => {
    if (!tableRows.length) return;
    const rows = tableRows.filter((row) => !/^\s*\|?[\s:|-]+\|?\s*$/.test(row));
    const parsed = rows.map((row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim()));
    if (parsed.length) {
      let html = '<div class="table-wrap"><table>';
      if (parsed.length > 1) {
        html += `<thead><tr>${parsed[0].map((cell) => `<th>${renderInlineMarkdown(cell)}</th>`).join("")}</tr></thead>`;
        html += `<tbody>${parsed.slice(1).map((row) => `<tr>${row.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join("")}</tr>`).join("")}</tbody>`;
      } else {
        html += `<tbody>${parsed.map((row) => `<tr>${row.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join("")}</tr>`).join("")}</tbody>`;
      }
      html += "</table></div>";
      out.push(html);
    }
    tableRows = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, "");
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      flushTable();
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      flushParagraph();
      flushList();
      tableRows.push(trimmed);
      continue;
    }
    if (tableRows.length) flushTable();
    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      flushParagraph();
      flushList();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      const level = Math.min(6, Math.max(2, headingMatch[1].length));
      out.push(`<h${level}>${renderInlineMarkdown(headingMatch[2])}</h${level}>`);
      continue;
    }

    const unorderedMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (unorderedMatch) {
      flushParagraph();
      if (listType !== "ul") {
        flushList();
        listType = "ul";
      }
      listItems.push(unorderedMatch[1]);
      continue;
    }

    const orderedMatch = trimmed.match(/^(\d+)[.)]\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      if (listType !== "ol") {
        flushList();
        listType = "ol";
        orderedStart = Number(orderedMatch[1]);
      }
      listItems.push(orderedMatch[2]);
      continue;
    }

    if (listType && listItems.length) {
      listItems[listItems.length - 1] += ` ${trimmed}`;
      continue;
    }
    paragraph.push(trimmed);
  }

  flushParagraph();
  flushList();
  flushTable();
  return out.join("\n");
}

function openManual(manualId) {
  const manual = state.manualById.get(manualId);
  if (!manual) return;
  state.lastFocused = document.activeElement;
  els.manualModalCategory.textContent = manual.category_name || manual.category;
  els.manualModalTitle.textContent = manual.title;

  const metaParts = [];
  if (manual.updated) metaParts.push(`Reviewed ${manual.updated}`);
  if (manual.confidence) metaParts.push(`Confidence: ${manual.confidence}`);
  if (manual.path) metaParts.push(manual.path);
  els.manualModalMeta.textContent = metaParts.join(" · ");

  if (manual.warnings && manual.warnings.length) {
    els.manualModalWarnings.innerHTML = "";
    const heading = document.createElement("h3");
    heading.textContent = "Danger signs / warnings";
    const list = document.createElement("ul");
    manual.warnings.forEach((warning) => {
      const item = document.createElement("li");
      item.textContent = warning;
      list.appendChild(item);
    });
    els.manualModalWarnings.append(heading, list);
    els.manualModalWarnings.hidden = false;
  } else {
    els.manualModalWarnings.hidden = true;
    els.manualModalWarnings.innerHTML = "";
  }

  const chunks = state.chunksByManual.get(manualId) || [];
  els.manualModalContent.innerHTML = renderMarkdown(chunks.map((chunk) => chunk.text).join("\n\n"));
  els.manualModal.hidden = false;
  document.body.style.overflow = "hidden";
  document.title = `${manual.title} — Offline Survival Brain`;
  els.manualModalClose.focus();
}

function closeManual() {
  if (els.manualModal.hidden) return;
  els.manualModal.hidden = true;
  document.body.style.overflow = "";
  document.title = "Offline Survival Brain";
  if (state.lastFocused && typeof state.lastFocused.focus === "function") {
    state.lastFocused.focus();
  } else {
    els.searchInput.focus();
  }
  state.lastFocused = null;
}

function handleGlobalKeydown(event) {
  if (els.manualModal.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeManual();
    return;
  }
  if (event.key !== "Tab") return;
  const focusable = Array.from(els.manualModal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
    .filter((element) => !element.disabled && element.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/* ---------- WebGPU and WebLLM model management ---------- */

function findModelRecord(webllm, modelId) {
  const list = webllm && webllm.prebuiltAppConfig && Array.isArray(webllm.prebuiltAppConfig.model_list)
    ? webllm.prebuiltAppConfig.model_list
    : [];
  return list.find((record) => record && record.model_id === modelId) || null;
}

function verifyRuntimeModelList(webllm) {
  const verification = {};
  Object.keys(MODEL_TIERS).forEach((key) => {
    const tier = MODEL_TIERS[key];
    verification[key] = {
      f16: Boolean(findModelRecord(webllm, tier.idF16)),
      f32: Boolean(findModelRecord(webllm, tier.idF32))
    };
    if (!verification[key].f16 || !verification[key].f32) {
      console.warn(`WebLLM model list check for ${tier.name}:`, verification[key]);
    }
  });
  state.modelListVerification = verification;
  return verification;
}

function resolveTierModel(webllm, tierKey) {
  const tier = MODEL_TIERS[tierKey];
  if (!tier) throw new Error("Unknown model tier.");
  const list = webllm && webllm.prebuiltAppConfig && Array.isArray(webllm.prebuiltAppConfig.model_list)
    ? webllm.prebuiltAppConfig.model_list
    : [];
  if (!list.length) throw new Error("WebLLM prebuiltAppConfig.model_list is empty.");

  const wantsF16 = Boolean(state.webgpu.supportsF16);
  const primaryId = wantsF16 ? tier.idF16 : tier.idF32;
  const secondaryId = wantsF16 ? tier.idF32 : tier.idF16;

  const primary = findModelRecord(webllm, primaryId);
  if (primary) {
    return {
      tierKey,
      modelId: primary.model_id,
      record: primary,
      fallbackUsed: !wantsF16,
      reason: wantsF16 ? "" : "shader-f16 is not supported; using the q4f32 fallback."
    };
  }
  const secondary = findModelRecord(webllm, secondaryId);
  if (secondary) {
    return {
      tierKey,
      modelId: secondary.model_id,
      record: secondary,
      fallbackUsed: true,
      reason: wantsF16
        ? "The q4f16 ID is not in this WebLLM build; using the q4f32 fallback."
        : "Using the q4f32 fallback."
    };
  }
  const familyPrefix = `${tier.base}-`;
  const family = list.find((record) => record
    && typeof record.model_id === "string"
    && record.model_id.startsWith(familyPrefix)
    && (record.model_id.includes("q4f16_1") || record.model_id.includes("q4f32_1")));
  if (family) {
    return {
      tierKey,
      modelId: family.model_id,
      record: family,
      fallbackUsed: true,
      reason: "Exact listed IDs changed; using the verified same-family fallback."
    };
  }
  throw new Error(`No matching model ID found in prebuiltAppConfig.model_list for ${tier.name} (${tier.idF16} or ${tier.idF32}).`);
}

function resolveSelectedModel(webllm) {
  const resolution = resolveTierModel(webllm, state.selectedTier);
  state.modelResolution = resolution;
  updateModelInfo();
  return resolution;
}

function requestESMCache() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.ready.then((registration) => {
    const worker = registration.active || navigator.serviceWorker.controller;
    if (worker) worker.postMessage({ type: "CACHE_WEBLLM" });
  }).catch(() => {
    // Service worker caching is optional.
  });
}

function loadWebLLM() {
  if (state.webllm) return Promise.resolve(state.webllm);
  if (!state.webllmPromise) {
    state.webllmError = "";
    state.webllmPromise = import(WEBLLM_ESM_URL)
      .then((module) => {
        const api = module && typeof module.CreateMLCEngine === "function"
          ? module
          : (module && module.default && typeof module.default.CreateMLCEngine === "function" ? module.default : null);
        if (!api) throw new Error("WebLLM loaded, but CreateMLCEngine was not found.");
        if (!api.prebuiltAppConfig || !Array.isArray(api.prebuiltAppConfig.model_list)) {
          throw new Error("WebLLM loaded without prebuiltAppConfig.model_list.");
        }
        state.webllm = api;
        verifyRuntimeModelList(api);
        requestESMCache();
        return api;
      })
      .catch((error) => {
        state.webllmPromise = null;
        state.webllmError = describeError(error);
        throw error;
      });
  }
  return state.webllmPromise;
}

/* ---------- Phone CPU model management (wllama WASM, no GPU) ---------- */

function wllamaWasmUrl() {
  return new URL("./vendor/wllama/wllama.wasm", document.baseURI).href;
}

function wllamaCompatWasmUrl() {
  return new URL("./vendor/wllama/wllama-compat.wasm", document.baseURI).href;
}

function requestCpuCache() {
  if (!("serviceWorker" in navigator) || navigator.onLine === false) return;
  navigator.serviceWorker.ready.then((registration) => {
    const worker = registration.active || navigator.serviceWorker.controller;
    if (worker) worker.postMessage({ type: "CACHE_PHONE_CPU" });
  }).catch(() => {
    // Service worker caching is optional.
  });
}

function loadWllama() {
  if (state.wllamaModule) return Promise.resolve(state.wllamaModule);
  if (!state.wllamaPromise) {
    state.wllamaPromise = import(WLLAMA_ESM_URL)
      .then((module) => {
        if (!module || typeof module.Wllama !== "function") {
          throw new Error("wllama loaded, but the Wllama class was not found.");
        }
        state.wllamaModule = module;
        return module;
      })
      .catch((error) => {
        state.wllamaPromise = null;
        throw error;
      });
  }
  return state.wllamaPromise;
}

function createCpuEngine(wllama, tier) {
  let activeAbort = null;
  return {
    kind: "cpu",
    modelId: tier.url,
    tierKey: tier.key,
    name: tier.name,
    unload: async () => {
      if (activeAbort) activeAbort.abort();
      try {
        await wllama.exit();
      } catch (error) {
        console.warn("Phone CPU unload warning:", describeError(error));
      }
    },
    interruptGenerate: async () => {
      if (activeAbort) activeAbort.abort();
    },
    chat: {
      completions: {
        create: async (request) => {
          if (activeAbort) activeAbort.abort();
          const controller = new AbortController();
          activeAbort = controller;
          let stream;
          try {
            stream = await wllama.createChatCompletion({
              ...request,
              stream: true,
              abortSignal: controller.signal,
              penalty_repeat: 1.15,
              penalty_last_n: 128
            });
          } catch (error) {
            if (activeAbort === controller) activeAbort = null;
            throw error;
          }
          return (async function* () {
            try {
              for await (const part of stream) yield part;
            } finally {
              if (activeAbort === controller) activeAbort = null;
            }
          })();
        }
      }
    }
  };
}

function loadCpuModel() {
  if (state.loadPromise) return state.loadPromise;
  if (state.searchOnly) return Promise.reject(new Error("Search-only mode is ON. Turn it off to use the AI model."));
  if (!cpuModeActive()) return Promise.reject(new Error("Phone CPU mode is only used when WebGPU is unavailable."));
  const tier = CPU_TIERS[state.selectedCpuTier];
  if (!tier) return Promise.reject(new Error("Unknown phone CPU model tier."));

  state.loadingModel = true;
  updateModelControls();
  updateChatModeUI();

  state.loadPromise = (async () => {
    try {
      requestCpuCache();
      if (state.engine && state.loadedTier === tier.key && state.loadedModelId === tier.url) {
        setProgress(100, "Phone CPU model ready", `${tier.file} is running on the phone CPU with a ${CPU_CONTEXT_SIZE}-token context.`);
        return { tierKey: tier.key, modelId: tier.file, url: tier.url, name: tier.name, cpu: true };
      }
      if (state.engine) await unloadEngine();

      els.progressWrap.hidden = false;
      setProgress(0, "Preparing phone CPU model", `Loading the CPU engine and checking ${tier.file} (${tier.sizeMB} MB)…`);

      const module = await loadWllama();
      const wllama = new module.Wllama(
        { default: wllamaWasmUrl() },
        { suppressNativeLog: true, logger: console, allowOffline: true }
      );
      if (typeof wllama.setCompat === "function") {
        // iPhone Safari lacks JSPI or relaxed SIMD. Use the vendored compat WASM
        // so the phone CPU model also works offline without a CDN request.
        wllama.setCompat({ wasm: wllamaCompatWasmUrl() });
      }

      const engine = createCpuEngine(wllama, tier);
      setProgress(0, "Checking cached phone CPU model", `${tier.file} (${tier.sizeMB} MB). The first download is saved in this browser for offline use.`);
      await wllama.loadModelFromUrl(tier.url, {
        useCache: true,
        n_ctx: CPU_CONTEXT_SIZE,
        n_threads: 1,
        n_gpu_layers: 0,
        jinja: true,
        chat_template: SMOL_CHAT_TEMPLATE,
        progressCallback: (progress) => {
          const loaded = progress && Number(progress.loaded) ? Number(progress.loaded) : 0;
          const total = progress && Number(progress.total) ? Number(progress.total) : tier.sizeMB * 1024 * 1024;
          const pct = total > 0 ? (loaded / total) * 100 : 0;
          const done = loaded >= total;
          const loadedMB = Math.round(loaded / 1048576);
          const totalMB = Math.round(total / 1048576);
          setProgress(
            pct,
            done ? "Loading phone CPU model" : "Downloading phone CPU model (one-time)",
            done ? `${tier.file} is saved. Starting it on the phone CPU…` : `${loadedMB} MB of ${totalMB} MB — keep this page open.`
          );
        }
      });

      state.cachedByTier[tier.key] = tier.file;
      persistCachedByTier();
      setModelBadgeFromState();

      if (state.searchOnly) {
        try {
          await wllama.exit();
        } catch (error) {
          console.warn("Unload after search-only toggle:", describeError(error));
        }
        setProgress(100, "Phone CPU model cached offline", "The model is cached. Search-only mode is ON, so it was unloaded.");
        return { tierKey: tier.key, modelId: tier.file, url: tier.url, name: tier.name, cpu: true };
      }

      state.engine = engine;
      state.loadedModelId = tier.url;
      state.loadedTier = tier.key;
      setProgress(100, "Phone CPU model ready", `${tier.file} is ready on the phone CPU with a ${CPU_CONTEXT_SIZE}-token context.`);
      announce(`Phone CPU model ready: ${tier.name}. AI answers now work without a GPU.`);
      return { tierKey: tier.key, modelId: tier.file, url: tier.url, name: tier.name, cpu: true };
    } catch (error) {
      els.progressWrap.hidden = false;
      els.progressLabel.textContent = "Phone CPU model load failed";
      els.progressDetail.textContent = `${friendlyCpuError(error)}.`;
      els.modelCacheNote.textContent = "The phone CPU model could not load. Direct manual excerpts and keyword search still work offline.";
      els.modelCacheNote.classList.remove("is-ready");
      throw error;
    } finally {
      state.loadingModel = false;
      state.loadPromise = null;
      setModelBadgeFromState();
      updateModelInfo();
      updateModelControls();
      updateChatModeUI();
    }
  })();

  return state.loadPromise;
}

function updateModelInfo() {
  if (!els.modelInfo) return;
  if (state.aiNeedsReload) {
    els.modelInfo.textContent = "The local AI stopped after a graphics error. Reload the page to restart it. Keyword search and direct manual excerpts still work offline.";
    return;
  }
  if (!state.gpuChecked) {
    els.modelInfo.textContent = "Checking WebGPU. If it is missing, chat switches to a small phone CPU model (no GPU needed).";
    return;
  }
  if (!state.webgpu.available) {
    const cpuTier = CPU_TIERS[state.selectedCpuTier];
    const cachedNote = state.cachedByTier[cpuTier.key]
      ? "Cached in this browser; it loads on the phone CPU when needed."
      : "Download it once while online; weights are saved in this browser for offline use.";
    els.modelInfo.textContent = `WebGPU is not available, so chat uses the phone CPU (wllama WASM, no GPU). ${cpuTier.name} · ${formatMB(cpuTier.sizeMB)} · context ${CPU_CONTEXT_SIZE} tokens · single thread. ${cachedNote}`;
    return;
  }
  const tier = MODEL_TIERS[state.selectedTier];
  if (!state.webllm) {
    const expectedId = state.webgpu.supportsF16 ? tier.idF16 : tier.idF32;
    const expectedVram = state.webgpu.supportsF16 ? tier.vramF16 : tier.vramF32;
    const contextSize = state.isMobile ? 2048 : 4096;
    const libraryNote = state.webllmError
      ? " WebLLM library is not cached yet; connect once online to load it."
      : " Exact model IDs are checked against prebuiltAppConfig.model_list at runtime.";
    els.modelInfo.textContent = `Expected: ${expectedId} · ${formatMB(expectedVram)} VRAM · context ${contextSize} tokens (${state.isMobile ? "mobile" : "desktop"}).${state.webgpu.supportsF16 ? "" : " shader-f16 is not supported here, so the q4f32 fallback ID is selected."}${libraryNote}`;
    return;
  }
  try {
    const resolution = state.modelResolution && state.modelResolution.tierKey === state.selectedTier
      ? state.modelResolution
      : resolveTierModel(state.webllm, state.selectedTier);
    state.modelResolution = resolution;
    const vram = resolution.record.vram_required_MB || (state.webgpu.supportsF16 ? tier.vramF16 : tier.vramF32);
    const contextSize = state.isMobile ? 2048 : 4096;
    const fallbackNote = resolution.reason ? ` ${resolution.reason}` : "";
    els.modelInfo.textContent = `Verified in prebuiltAppConfig.model_list: ${resolution.modelId} · ${formatMB(vram)} VRAM · context ${contextSize} tokens (${state.isMobile ? "mobile" : "desktop"}).${fallbackNote}`;
  } catch (error) {
    state.modelResolution = null;
    els.modelInfo.textContent = `Model ID verification failed: ${describeError(error)}. Keyword search and manuals still work offline.`;
  }
}

async function detectWebGPU() {
  state.gpuChecked = false;
  setBadge("gpu", "Checking…", "checking");
  if (!("gpu" in navigator) || !navigator.gpu) {
    state.gpuChecked = true;
    state.webgpu = { available: false, supportsF16: false, error: "navigator.gpu is not available" };
    updateGpuUi({ notifyFallback: true });
    return state.webgpu;
  }
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      state.gpuChecked = true;
      state.webgpu = { available: false, supportsF16: false, error: "No WebGPU adapter found" };
      updateGpuUi({ notifyFallback: true });
      return state.webgpu;
    }
    let supportsF16 = false;
    const features = adapter.features;
    if (features) {
      if (typeof features.has === "function") {
        supportsF16 = features.has("shader-f16");
      } else {
        try {
          supportsF16 = Array.from(features).includes("shader-f16");
        } catch (error) {
          supportsF16 = false;
        }
      }
    }
    state.gpuChecked = true;
    state.webgpu = { available: true, supportsF16, error: "" };
    updateGpuUi();
  } catch (error) {
    state.gpuChecked = true;
    state.webgpu = { available: false, supportsF16: false, error: describeError(error) };
    updateGpuUi({ notifyFallback: true });
  }
  return state.webgpu;
}

function updateGpuUi(options) {
  const opts = options || {};
  if (!state.gpuChecked) {
    setBadge("gpu", "Checking…", "checking");
    els.aiFallbackNote.hidden = true;
    populateModelSelect();
    updateModelInfo();
    updateModelControls();
    updateChatModeUI();
    return;
  }
  if (state.webgpu.available) {
    setBadge("gpu", "Available", "ok");
    els.aiFallbackNote.hidden = true;
    els.aiFallbackNote.textContent = "";
  } else {
    setBadge("gpu", "CPU mode", "warn");
    els.aiFallbackNote.hidden = false;
    els.aiFallbackNote.textContent = "WebGPU is not available in this browser, so AI chat uses a small phone CPU model instead (no GPU needed). Direct manual excerpts and keyword search work right now. Download the CPU model once while online for AI answers.";
    requestCpuCache();
    if (opts.notifyFallback) {
      showBanner("WebGPU is not available here, so AI chat now uses a small phone CPU model (no GPU needed). Search and direct manual excerpts work now. Download the phone CPU model once while online for AI answers.", "warn");
    }
  }
  populateModelSelect();
  setModelBadgeFromState();
  updateModelInfo();
  updateModelControls();
  updateChatModeUI();
}

function setProgress(percent, label, detail) {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  els.progressWrap.hidden = false;
  els.modelProgress.value = value;
  els.progressPercent.textContent = `${Math.round(value)}%`;
  els.progressLabel.textContent = label || "Preparing offline model…";
  els.progressDetail.textContent = detail || "";
}

function persistCachedByTier() {
  safeSetStorage(STORAGE_KEYS.cachedByTier, JSON.stringify(state.cachedByTier));
}

function markModelCached(resolved) {
  if (!resolved || !resolved.modelId) return;
  state.cachedByTier[state.selectedTier] = resolved.modelId;
  persistCachedByTier();
  setBadge("model", "Cached", "ok");
}

async function refreshCacheStatus() {
  if (!state.webllm) {
    setModelBadgeFromState();
    return;
  }
  try {
    const resolved = resolveSelectedModel(state.webllm);
    const cached = await state.webllm.hasModelInCache(resolved.modelId, state.webllm.prebuiltAppConfig);
    if (cached) {
      state.cachedByTier[state.selectedTier] = resolved.modelId;
    } else {
      delete state.cachedByTier[state.selectedTier];
    }
    persistCachedByTier();
  } catch (error) {
    updateModelInfo();
  }
  setModelBadgeFromState();
  updateModelControls();
  updateChatModeUI();
}

function maybeBackgroundPreflight() {
  if (state.backgroundPreflightStarted || state.searchOnly || !state.gpuChecked || !state.webgpu.available || !navigator.onLine) return;
  state.backgroundPreflightStarted = true;
  window.setTimeout(async () => {
    if (state.webllm) return;
    try {
      const webllm = await loadWebLLM();
      verifyRuntimeModelList(webllm);
      updateModelInfo();
      await refreshCacheStatus();
    } catch (error) {
      // Background check is optional. The UI explains the local fallback.
      state.backgroundPreflightStarted = false;
      updateModelInfo();
    }
  }, 400);
}

async function unloadEngine() {
  const engine = state.engine;
  state.engine = null;
  state.loadedModelId = null;
  state.loadedTier = null;
  if (engine && typeof engine.unload === "function") {
    try {
      await engine.unload();
    } catch (error) {
      console.warn("Unload model warning:", describeError(error));
    }
  }
}

async function loadSelectedModel() {
  if (cpuModeActive()) return loadCpuModel();
  if (state.loadPromise) return state.loadPromise;
  if (state.searchOnly) throw new Error("Search-only mode is ON. Turn it off to use the AI model.");
  if (!state.webgpu.available) throw new Error("WebGPU is not available in this browser.");

  state.loadingModel = true;
  updateModelControls();
  updateChatModeUI();

  state.loadPromise = (async () => {
    try {
      const webllm = await loadWebLLM();
      verifyRuntimeModelList(webllm);
      const resolved = resolveSelectedModel(webllm);

      if (state.engine && state.loadedModelId !== resolved.modelId) {
        await unloadEngine();
      }
      if (state.engine && state.loadedModelId === resolved.modelId) {
        state.loadedTier = state.selectedTier;
        markModelCached(resolved);
        setProgress(100, "Model cached offline", `${resolved.modelId} is ready in WebGPU.`);
        return resolved;
      }

      els.progressWrap.hidden = false;
      setProgress(0, "Preparing offline model", `Checking ${resolved.modelId} in prebuiltAppConfig.model_list…`);

      const contextWindowSize = state.isMobile ? 2048 : 4096;
      const chatOpts = {
        context_window_size: contextWindowSize,
        temperature: 0.1,
        top_p: 0.85
      };

      const engine = await webllm.CreateMLCEngine(resolved.modelId, {
        appConfig: webllm.prebuiltAppConfig,
        initProgressCallback: (report) => {
          const rawProgress = report && typeof report.progress === "number" ? report.progress : 0;
          const pct = Math.max(0, Math.min(1, rawProgress)) * 100;
          const detail = report && report.text ? String(report.text) : "Saving weights to browser storage…";
          const label = /from cache|loaded from cache/i.test(detail)
            ? "Loading cached model weights"
            : "Downloading & saving weights to browser storage";
          setProgress(pct, label, detail);
        }
      }, chatOpts);

      markModelCached(resolved);

      if (state.searchOnly) {
        try {
          if (typeof engine.unload === "function") await engine.unload();
        } catch (error) {
          console.warn("Unload after search-only toggle:", describeError(error));
        }
        setProgress(100, "Model cached offline", "Weights are cached. Search-only mode is ON, so the model was unloaded.");
        return resolved;
      }

      state.engine = engine;
      state.loadedModelId = resolved.modelId;
      state.loadedTier = state.selectedTier;
      setProgress(100, "Model cached offline", `${resolved.modelId} is ready in WebGPU with a ${contextWindowSize}-token context.`);
      announce(`Model cached: ${resolved.modelId}. AI answers are now available offline.`);
      return resolved;
    } catch (error) {
      els.progressWrap.hidden = false;
      els.progressLabel.textContent = "Model load failed";
      els.progressDetail.textContent = isGpuSessionError(error) ? friendlyAiError(error) : describeError(error);
      if (isGpuSessionError(error)) {
        state.aiNeedsReload = true;
        updateModelInfo();
      }
      els.modelCacheNote.textContent = state.aiNeedsReload
        ? "The local AI stopped after a graphics error. Reload the page to restart it. Keyword search and manuals still work offline."
        : "Model not cached. Keyword search and manuals still work offline.";
      els.modelCacheNote.classList.remove("is-ready");
      throw error;
    } finally {
      state.loadingModel = false;
      state.loadPromise = null;
      setModelBadgeFromState();
      updateModelControls();
      updateChatModeUI();
    }
  })();

  return state.loadPromise;
}

function updateModelControls() {
  if (!els.cacheModelBtn) return;
  const cpuMode = cpuModeActive();
  const tierKey = currentTierKey();
  const tier = ALL_TIERS[tierKey];
  const gpuReady = state.gpuChecked && state.webgpu.available;
  const idle = !state.loadingModel && !state.generating && !state.busy;
  const modeReady = cpuMode || gpuReady;
  const aiAllowed = state.aiNeedsReload ? (!state.searchOnly && idle) : (modeReady && !state.searchOnly && idle);
  const cached = Boolean(state.cachedByTier[tierKey]);
  const loaded = Boolean(state.engine && state.loadedTier === tierKey);
  const resolvedId = cachedModelForTier(tierKey);

  els.modelSelect.disabled = !idle || state.aiNeedsReload;
  els.cacheModelBtn.disabled = !aiAllowed;

  let buttonText = "Download & Cache Model";
  if (state.searchOnly) {
    buttonText = "AI Off (Search-Only)";
  } else if (state.aiNeedsReload) {
    buttonText = "Reload Page to Restart AI";
  } else if (state.loadingModel) {
    buttonText = "Downloading / Loading…";
  } else if (state.generating || state.busy) {
    buttonText = "Preparing Answer…";
  } else if (cached && loaded) {
    buttonText = "Model Cached & Loaded";
  } else if (cached) {
    buttonText = "Load Cached Model";
  } else if (cpuMode) {
    buttonText = "Download & Cache Phone Model";
  }
  els.cacheModelBtn.textContent = buttonText;

  if (state.searchOnly) {
    els.cacheModelBtn.title = "Turn off Search-Only mode to download or use the AI model.";
  } else if (state.aiNeedsReload) {
    els.cacheModelBtn.title = "Reload the page to create a fresh WebGPU session and restart the local AI.";
  } else if (!state.gpuChecked) {
    els.cacheModelBtn.title = "Checking WebGPU…";
  } else if (cpuMode) {
    if (!tier) {
      els.cacheModelBtn.title = "The phone CPU model is not configured.";
    } else if (state.loadingModel) {
      els.cacheModelBtn.title = "The phone CPU model is loading from browser storage or downloading.";
    } else if (state.generating || state.busy) {
      els.cacheModelBtn.title = "Wait for the current answer to finish.";
    } else if (cached) {
      els.cacheModelBtn.title = "Load the cached phone CPU model; no download is needed and no GPU is used.";
    } else {
      els.cacheModelBtn.title = `Download and cache ${tier.name} (about ${tier.sizeMB} MB) to run AI on the phone CPU with no GPU.`;
    }
  } else if (!gpuReady) {
    els.cacheModelBtn.title = "WebGPU is not available in this browser.";
  } else if (state.loadingModel) {
    els.cacheModelBtn.title = "The model is loading from browser storage or downloading.";
  } else if (state.generating || state.busy) {
    els.cacheModelBtn.title = "Wait for the current answer to finish.";
  } else if (cached) {
    els.cacheModelBtn.title = "Load the cached model into WebGPU; no download is needed.";
  } else {
    const expectedVram = state.webgpu.supportsF16 ? tier.vramF16 : tier.vramF32;
    els.cacheModelBtn.title = `Download and cache ${tier.name} (about ${formatMB(expectedVram)} VRAM) for offline use.`;
  }

  if (!state.loadingModel) {
    if (state.aiNeedsReload) {
      els.modelCacheNote.textContent = "The local AI stopped after a graphics error. Reload the page (or tap “Reload Page to Restart AI”) to try it again. Manual excerpts and search still work.";
      els.modelCacheNote.classList.remove("is-ready");
    } else if (cpuMode) {
      if (!resolvedId) {
        els.modelCacheNote.textContent = "No GPU needed. Tap “Download & Cache Phone Model” once while online. The weights are saved in this browser for offline use.";
        els.modelCacheNote.classList.remove("is-ready");
      } else if (loaded) {
        els.modelCacheNote.textContent = `Ready without a GPU: ${resolvedId} is running on the phone CPU.`;
        els.modelCacheNote.classList.add("is-ready");
      } else {
        els.modelCacheNote.textContent = `Cached in this browser: ${resolvedId}. It loads from storage when you ask a question or tap Load Cached Model.`;
        els.modelCacheNote.classList.add("is-ready");
      }
    } else if (!resolvedId) {
      els.modelCacheNote.textContent = "The AI model is optional. Downloading requires one internet connection; weights are saved in this browser for offline use.";
      els.modelCacheNote.classList.remove("is-ready");
    } else if (loaded) {
      els.modelCacheNote.textContent = `Cached and loaded: ${resolvedId}. It can answer questions offline on this device.`;
      els.modelCacheNote.classList.add("is-ready");
    } else {
      els.modelCacheNote.textContent = `Cached in this browser: ${resolvedId}. It loads from storage when you ask a question or tap Load Cached Model.`;
      els.modelCacheNote.classList.add("is-ready");
    }
  }

  els.quickPrompts.querySelectorAll(".quick-btn").forEach((button) => {
    button.disabled = state.generating || state.busy;
  });
  els.chatSendBtn.disabled = state.generating || state.busy;
}

function updateChatModeUI() {
  if (!els.aiReadyPill) return;
  const cpuMode = cpuModeActive();
  const gpuReady = state.gpuChecked && state.webgpu.available;
  const tierKey = currentTierKey();
  const tier = ALL_TIERS[tierKey];
  const cached = Boolean(state.cachedByTier[tierKey]);
  const loaded = Boolean(state.engine && state.loadedTier === tierKey);
  let pillText = "Search fallback";
  let pillClass = "pill pill-amber";
  let placeholder = "Ask a survival question…";
  let sendLabel = "Ask AI";
  let hint = "The AI uses only retrieved manual excerpts. It replies with “INSUFFICIENT DATA IN SURVIVAL DATABASE — DO NOT GUESS” when the guides do not cover your question.";
  if (els.aiEyebrow) {
    els.aiEyebrow.textContent = cpuMode
      ? "No GPU needed · Phone CPU (wllama WASM)"
      : (!state.gpuChecked ? "Optional sub-1B model · WebGPU or phone CPU" : "Optional sub-1B model · WebGPU");
  }

  if (state.searchOnly) {
    pillText = "Search-only";
    pillClass = "pill pill-amber";
    placeholder = "Search manuals instead (AI is off)…";
    sendLabel = "Search";
    hint = "Search-only mode is ON. AI inference is disabled to save battery; questions show direct manual excerpts and keyword matches from the survival index.";
  } else if (state.aiNeedsReload) {
    pillText = "Reload page for AI";
    pillClass = "pill pill-amber";
    placeholder = "Search manuals instead (reload to restart AI)…";
    sendLabel = "Search";
    hint = "The local AI stopped after a graphics error. Reload the page to restart it. Until then, questions show direct manual excerpts and keyword matches.";
  } else if (!state.gpuChecked) {
    pillText = "Checking WebGPU…";
    pillClass = "pill pill-blue";
  } else if (cpuMode) {
    placeholder = "Ask a survival question…";
    sendLabel = cached || loaded ? "Ask AI" : "Ask";
    if (state.loadingModel) {
      pillText = "Loading CPU model…";
      pillClass = "pill pill-blue";
      hint = `The phone CPU model is loading. The first download is about ${tier ? formatMB(tier.sizeMB) : "271 MB"}. Keep this page open; no GPU is used.`;
    } else if (state.generating) {
      pillText = "CPU writing answer…";
      pillClass = "pill pill-blue";
      hint = "The phone CPU is writing an answer from the manual excerpts. No GPU is used; this can take 30–90 seconds.";
    } else if (state.busy) {
      pillText = "Preparing answer…";
      pillClass = "pill pill-blue";
    } else if (loaded) {
      pillText = "CPU AI ready";
      pillClass = "pill pill-green";
      hint = "Phone CPU AI is ready without a GPU. Answers use only retrieved manual excerpts and cite the manuals.";
    } else if (cached) {
      pillText = "CPU model cached";
      pillClass = "pill pill-blue";
      hint = "The cached phone CPU model loads from storage on your first question. No GPU is needed.";
    } else {
      pillText = "Download CPU model";
      pillClass = "pill pill-amber";
      hint = "No GPU needed. Download the phone CPU model once while online for AI answers. Until then, questions show direct manual excerpts and keyword matches.";
    }
  } else if (!gpuReady) {
    pillText = "Search fallback";
    pillClass = "pill pill-amber";
    placeholder = "Search manuals instead (WebGPU unavailable)…";
    sendLabel = "Search";
    hint = "WebGPU is not available in this browser. AI chat is off; questions show direct manual excerpts and keyword matches. Keyword search and manuals work offline.";
  } else if (state.loadingModel) {
    pillText = "Loading model…";
    pillClass = "pill pill-blue";
  } else if (state.generating) {
    pillText = "Writing answer…";
    pillClass = "pill pill-blue";
  } else if (state.busy) {
    pillText = "Preparing answer…";
    pillClass = "pill pill-blue";
  } else if (loaded) {
    pillText = "AI ready";
    pillClass = "pill pill-green";
  } else if (cached) {
    pillText = "Model cached";
    pillClass = "pill pill-blue";
    hint = "The cached model loads into WebGPU on your first question. Answers use only retrieved manual excerpts.";
  } else {
    pillText = "Download model first";
    pillClass = "pill pill-amber";
    hint = "Download the model once while online to enable AI. Until then, questions show direct manual excerpts. The AI replies with “INSUFFICIENT DATA IN SURVIVAL DATABASE — DO NOT GUESS” when the guides do not cover a question.";
  }

  els.aiReadyPill.textContent = pillText;
  els.aiReadyPill.className = pillClass;
  els.chatInput.placeholder = placeholder;
  els.chatSendBtn.textContent = sendLabel;
  els.chatHint.textContent = hint;
}

async function handleModelChange() {
  if (state.aiNeedsReload) {
    els.modelSelect.value = currentTierKey();
    return;
  }
  if (state.busy || state.loadingModel) {
    els.modelSelect.value = currentTierKey();
    return;
  }
  const cpuMode = cpuModeActive();
  const tiers = tiersForMode();
  const previousKey = currentTierKey();
  const newTier = els.modelSelect.value;
  if (!tiers[newTier] || newTier === previousKey) {
    els.modelSelect.value = previousKey;
    return;
  }
  if (cpuMode) {
    state.selectedCpuTier = newTier;
    safeSetStorage(STORAGE_KEYS.cpuTier, newTier);
  } else {
    state.selectedTier = newTier;
    safeSetStorage(STORAGE_KEYS.tier, newTier);
  }
  state.modelResolution = null;
  els.progressWrap.hidden = true;
  els.modelCacheNote.classList.remove("is-ready");
  els.modelCacheNote.textContent = cpuMode
    ? "No GPU needed. Tap “Download & Cache Phone Model” once while online. The weights are saved in this browser for offline use."
    : "The AI model is optional. Downloading requires one internet connection; weights are saved in this browser for offline use.";
  if (state.generating) {
    try {
      if (state.engine && typeof state.engine.interruptGenerate === "function") await state.engine.interruptGenerate();
    } catch (error) {
      // Ignore interrupt errors while switching models.
    }
  }
  await unloadEngine();
  setModelBadgeFromState();
  updateModelInfo();
  updateModelControls();
  updateChatModeUI();

  if (!cpuMode && state.webllm) {
    try {
      verifyRuntimeModelList(state.webllm);
      const resolved = resolveSelectedModel(state.webllm);
      const cached = await state.webllm.hasModelInCache(resolved.modelId, state.webllm.prebuiltAppConfig);
      if (cached) {
        state.cachedByTier[newTier] = resolved.modelId;
      } else {
        delete state.cachedByTier[newTier];
      }
      persistCachedByTier();
    } catch (error) {
      updateModelInfo();
    }
    setModelBadgeFromState();
    updateModelControls();
    updateChatModeUI();
  }
}

async function handleCacheClick() {
  if (state.searchOnly) {
    showBanner("Search-only mode is ON. Turn it off to download or load the AI model.", "info");
    return;
  }
  if (state.aiNeedsReload) {
    window.location.reload();
    return;
  }
  if (!state.gpuChecked) return;
  if (!cpuModeActive() && !state.webgpu.available) {
    showBanner("WebGPU is not available in this browser. Keyword search and manuals still work offline.", "warn");
    return;
  }
  if (state.loadingModel || state.busy) return;

  try {
    hideBanner();
    if (cpuModeActive()) requestCpuCache();
    const resolved = await loadSelectedModel();
    if (state.searchOnly) return;
    if (resolved && resolved.cpu) {
      els.modelCacheNote.textContent = `Ready offline: ${resolved.name} (${resolved.modelId}) is cached in this browser and loaded on the phone CPU. No GPU is needed.`;
    } else {
      els.modelCacheNote.textContent = `Ready offline: ${resolved.modelId} is cached in this browser and loaded for WebGPU answers.`;
    }
    els.modelCacheNote.classList.add("is-ready");
    updateModelControls();
    updateChatModeUI();
  } catch (error) {
    if (state.aiNeedsReload) {
      els.modelCacheNote.textContent = "The local AI stopped after a graphics error. Reload the page to restart it. Keyword search and manuals still work offline.";
      els.modelCacheNote.classList.remove("is-ready");
      showBanner("The local AI could not restart because the graphics device did not respond. Reload the page to try again. Keyword search and manuals still work.", "error");
    } else if (cpuModeActive()) {
      els.modelCacheNote.textContent = "Phone CPU model not ready. Direct manual excerpts and keyword search still work offline.";
      els.modelCacheNote.classList.remove("is-ready");
      showBanner(`Could not download or load the phone CPU model: ${friendlyCpuError(error)}. Direct manual excerpts and keyword search still work.`, "error");
    } else {
      els.modelCacheNote.textContent = "Model not cached. Keyword search and manuals still work offline.";
      els.modelCacheNote.classList.remove("is-ready");
      showBanner(`Could not download or load the model (${describeError(error)}). Keyword search and manuals still work. Connect once to the internet for the first download, then try again.`, "error");
    }
    updateModelControls();
    updateChatModeUI();
    updateModelInfo();
  }
}

/* ---------- Chat and retrieval agent ---------- */

function scrollChat() {
  els.chatLog.scrollTop = els.chatLog.scrollHeight;
}

function appendUserMessage(text) {
  const root = document.createElement("div");
  root.className = "msg msg-user";
  const head = document.createElement("div");
  head.className = "msg-head";
  head.textContent = "You";
  const body = document.createElement("div");
  body.className = "msg-body";
  body.textContent = text;
  root.append(head, body);
  els.chatLog.appendChild(root);
  scrollChat();
  return { root, body };
}

function appendAssistantMessage(text) {
  const root = document.createElement("div");
  root.className = "msg msg-assistant";
  const head = document.createElement("div");
  head.className = "msg-head";
  head.textContent = "Offline Survival Brain";
  const body = document.createElement("div");
  body.className = "msg-body";
  body.textContent = text;
  root.append(head, body);
  els.chatLog.appendChild(root);
  scrollChat();
  return { root, body };
}

function renderSources(root, chunks) {
  const details = document.createElement("details");
  details.className = "msg-sources";
  const summary = document.createElement("summary");
  summary.textContent = `Sources Consulted (${chunks.length})`;
  const list = document.createElement("ol");
  chunks.forEach((chunk, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "source-link";
    button.textContent = `[${index + 1}] ${chunk.manual_title}`;
    button.addEventListener("click", () => openManual(chunk.manual_id));
    const meta = document.createElement("span");
    meta.className = "source-meta";
    meta.textContent = `${chunk.section} · ${chunk.category_name}`;
    item.append(button, meta);
    list.appendChild(item);
  });
  details.append(summary, list);
  root.appendChild(details);
}

function renderFallbackExcerpts(root, chunks) {
  const shown = pickTopPair(chunks);
  if (!shown.length) return;
  const wrap = document.createElement("div");
  wrap.className = "fallback-excerpts";
  shown.forEach((chunk, index) => {
    const section = document.createElement("section");
    section.className = "fallback-excerpt";
    const head = document.createElement("button");
    head.type = "button";
    head.className = "fallback-excerpt-head";
    head.textContent = `${index + 1}. ${chunk.manual_title} — ${chunk.section}`;
    const meta = document.createElement("span");
    meta.textContent = `${chunk.category_name} · tap to open the full manual`;
    head.appendChild(meta);
    head.addEventListener("click", () => openManual(chunk.manual_id));
    const body = document.createElement("div");
    body.className = "manual-content fallback-excerpt-body";
    body.innerHTML = renderMarkdown(chunk.text);
    section.append(head, body);
    wrap.appendChild(section);
  });
  root.appendChild(wrap);
}

function hasRunawayRepetition(text) {
  const words = normalizeText(text).match(/[a-z0-9,%.]+/g) || [];
  if (words.length < 24) return false;
  const counts = new Map();
  for (let i = 0; i + 4 <= words.length; i += 1) {
    const gram = words.slice(i, i + 4).join(" ");
    const next = (counts.get(gram) || 0) + 1;
    if (next >= 3) return true;
    counts.set(gram, next);
  }
  return false;
}

function renderCpuAnswerExcerpts(root, chunks, startOpen) {
  const shown = pickTopPair(chunks);
  if (!shown.length) return;
  const details = document.createElement("details");
  details.className = "msg-sources msg-cpu-excerpts";
  details.open = Boolean(startOpen);
  const summary = document.createElement("summary");
  summary.textContent = "Exact manual excerpts used (check these)";
  const note = document.createElement("p");
  note.className = "fallback-note";
  note.textContent = "The phone CPU model is small and can miss or mix up details. Check this exact text or open the cited manual.";
  details.append(summary, note);
  renderFallbackExcerpts(details, shown);
  root.appendChild(details);
}

function appendFallbackAnswer(reason, question) {
  const chunks = retrieveAgentChunks(question);
  const message = appendAssistantMessage(reason);

  if (chunks.length) {
    renderFallbackExcerpts(message.root, chunks);
    const links = document.createElement("div");
    links.className = "fallback-links";
    chunks.forEach((chunk, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "fallback-link";
      button.textContent = `${index + 1}. ${chunk.manual_title} — ${chunk.section}`;
      const meta = document.createElement("span");
      meta.textContent = `${chunk.category_name} · tap to open the full manual`;
      button.appendChild(meta);
      button.addEventListener("click", () => openManual(chunk.manual_id));
      links.appendChild(button);
    });
    message.root.appendChild(links);
    renderSources(message.root, chunks);
  } else {
    const note = document.createElement("p");
    note.className = "fallback-note";
    note.textContent = "No manual sections matched this question. Try simpler keywords in the search box, such as bleeding, water, fire, or CPR.";
    message.root.appendChild(note);
  }

  if (question && els.searchInput.value.trim() !== question) {
    els.searchInput.value = question;
    state.query = question;
    els.searchClear.hidden = false;
    runSearch();
  }
  scrollChat();
  return message;
}

function buildAgentMessages(userQuery, chunks) {
  const excerpts = chunks.map((chunk, index) => [
    `[${index + 1}] MANUAL TITLE: "${chunk.manual_title}"`,
    `SECTION: ${chunk.section}`,
    chunk.text
  ].join("\n")).join("\n\n---\n\n");

  const system = [
    "You are Offline Survival Brain, a strict emergency field assistant.",
    "Use ONLY the manual excerpts below and the user's question. Do not use outside knowledge and do not guess.",
    "Rules:",
    "- Give concise numbered life-safety steps.",
    "- If there is danger, put every WARNING: line first, before the steps.",
    "- Cite exact manual titles in square brackets, for example [\"Bleeding and Trauma — First Actions\"].",
    "- Copy numbers, units, and altitudes exactly from the excerpts. Never add or repeat a number or phrase.",
    `- If the excerpts do not clearly cover the question, or a needed dose, measurement, or identification is missing, reply exactly: ${INSUFFICIENT_TEXT}`,
    "- Do not invent facts, doses, measurements, or citations.",
    "- End with: This is not a substitute for professional care.",
    "",
    "MANUAL EXCERPTS (only allowed source):",
    excerpts
  ].join("\n");

  return [
    { role: "system", content: system },
    {
      role: "user",
      content: `${userQuery}\n\nUse only the excerpts. Numbered steps. WARNING: lines first. Cite exact manual titles. If not clearly covered, reply exactly: ${INSUFFICIENT_TEXT}`
    }
  ];
}

async function runSurvivalAgent(userQuery, onToken) {
  const chunks = retrieveAgentChunks(userQuery);
  if (!chunks.length) {
    return { text: INSUFFICIENT_TEXT, chunks: [], skippedModel: true };
  }
  if (!state.engine) {
    throw new Error("The local AI model is not loaded.");
  }
  const messages = buildAgentMessages(userQuery, chunks);
  const stream = await state.engine.chat.completions.create({
    messages,
    stream: true,
    temperature: 0.1,
    top_p: 0.85,
    max_tokens: 360
  });

  let text = "";
  for await (const part of stream) {
    if (state.searchOnly) {
      try {
        if (typeof state.engine.interruptGenerate === "function") await state.engine.interruptGenerate();
      } catch (error) {
        // Best-effort interrupt.
      }
      break;
    }
    const delta = part && part.choices && part.choices[0] && part.choices[0].delta && part.choices[0].delta.content;
    if (typeof delta === "string" && delta) {
      text += delta;
      if (typeof onToken === "function") onToken(delta, text);
    }
  }
  return { text: text.trim(), chunks };
}

async function askQuestion(rawQuestion) {
  const question = String(rawQuestion || "").trim();
  if (!question || state.generating || state.busy) return;
  state.busy = true;
  updateModelControls();
  updateChatModeUI();
  try {
    await answerQuestion(question);
  } finally {
    state.busy = false;
    updateModelControls();
    updateChatModeUI();
  }
}

async function prepareAndRunCpuQuestion(question) {
  const tier = CPU_TIERS[state.selectedCpuTier];
  if (!tier) {
    appendFallbackAnswer("The phone CPU model is not configured. Direct excerpts from the closest manuals:", question);
    return;
  }
  const alreadyLoaded = Boolean(state.engine && state.engine.kind === "cpu" && state.loadedTier === tier.key);
  if (!alreadyLoaded && !state.cachedByTier[tier.key]) {
    appendFallbackAnswer(`The ${tier.name} phone CPU model (about ${formatMB(tier.sizeMB)}) is not downloaded yet. Tap “Download & Cache Phone Model” once while online to turn on AI answers without a GPU. Direct excerpts from the closest manuals:`, question);
    return;
  }

  const assistant = appendAssistantMessage("Preparing phone CPU answer…");
  if (!alreadyLoaded) {
    assistant.body.textContent = "Loading the cached phone CPU model…";
    let modelLoadFailed = null;
    try {
      await loadSelectedModel();
    } catch (error) {
      modelLoadFailed = error;
    }
    if (modelLoadFailed) {
      assistant.root.remove();
      const problem = friendlyCpuError(modelLoadFailed);
      showBanner(`The phone CPU model could not load: ${problem}. Direct manual excerpts and keyword search still work offline.`, "error");
      appendFallbackAnswer(`The phone CPU model could not load: ${problem}. Direct excerpts from the closest manuals:`, question);
      return;
    }
  }

  if (state.searchOnly) {
    assistant.body.textContent = "Stopped: search-only mode is ON. AI inference is disabled.";
    scrollChat();
    updateModelControls();
    updateChatModeUI();
    return;
  }

  await runLoadedAssistant(question, assistant);
}

async function runLoadedAssistant(question, assistant) {
  const cpuEngine = Boolean(state.engine && state.engine.kind === "cpu");
  const thinking = cpuEngine ? CPU_THINKING_TEXT : THINKING_TEXT;
  state.generating = true;
  assistant.root.classList.add("streaming");
  assistant.body.textContent = thinking;
  updateModelControls();
  updateChatModeUI();

  try {
    const result = await runSurvivalAgent(question, (delta, fullText) => {
      assistant.body.textContent = fullText;
      scrollChat();
    });
    let finalText = result && result.text ? result.text : INSUFFICIENT_TEXT;
    let repeated = false;
    if (cpuEngine && finalText !== INSUFFICIENT_TEXT && hasRunawayRepetition(finalText)) {
      repeated = true;
      finalText = "The phone CPU model started repeating itself, so the generated answer was replaced with exact manual excerpts. Read the excerpts and Sources Consulted below.";
    }
    assistant.root.classList.remove("streaming");
    assistant.body.textContent = finalText;
    if (result && result.chunks && result.chunks.length) {
      renderSources(assistant.root, result.chunks);
      if (cpuEngine) renderCpuAnswerExcerpts(assistant.root, result.chunks, repeated);
    }
  } catch (error) {
    assistant.root.classList.remove("streaming");
    if (state.searchOnly || isAbortError(error)) {
      const current = assistant.body.textContent ? assistant.body.textContent.trim() : "";
      const partial = current === thinking ? "" : current;
      assistant.body.textContent = `${partial ? `${partial}\n\n` : ""}Stopped — search-only mode is ON.`;
    } else {
      assistant.root.remove();
      const wasCpu = Boolean(state.engine && state.engine.kind === "cpu");
      await unloadEngine();
      let reason;
      if (wasCpu) {
        const problem = friendlyCpuError(error);
        reason = `The phone CPU model could not finish: ${problem}.`;
        showBanner(`Phone CPU generation failed: ${problem}. Direct manual excerpts and keyword search still work.`, "error");
      } else if (isGpuSessionError(error)) {
        state.aiNeedsReload = true;
        reason = "The local AI engine stopped after a graphics error. Reload the page (or tap “Reload Page to Restart AI”) to try it again.";
        showBanner("The local AI stopped after a graphics error. Reload the page to restart it. Manual excerpts and search still work.", "error");
      } else {
        reason = `The local AI model could not finish (${friendlyAiError(error)}).`;
        showBanner(`AI generation failed: ${friendlyAiError(error)} Keyword search and manuals still work.`, "error");
      }
      updateModelInfo();
      appendFallbackAnswer(`${reason} Direct excerpts from the closest manuals:`, question);
    }
  } finally {
    state.generating = false;
    assistant.root.classList.remove("streaming");
    updateModelControls();
    updateChatModeUI();
    scrollChat();
  }
}

async function answerQuestion(question) {
  appendUserMessage(question);
  els.chatInput.value = "";

  if (!state.index) {
    appendFallbackAnswer("The survival index is not loaded yet. Reload the page or start the local server with start-mac.command or start-windows.bat.", question);
    return;
  }

  if (state.searchOnly) {
    appendFallbackAnswer("Search-only mode is ON. AI inference is disabled to save battery. Direct excerpts from the closest manuals:", question);
    return;
  }

  if (state.aiNeedsReload) {
    appendFallbackAnswer("The local AI stopped after a graphics error. Reload the page (or tap “Reload Page to Restart AI”) to try it again. Direct excerpts from the closest manuals:", question);
    return;
  }

  if (!state.gpuChecked) {
    await detectWebGPU();
  }
  if (cpuModeActive()) {
    await prepareAndRunCpuQuestion(question);
    return;
  }
  if (!state.webgpu.available) {
    appendFallbackAnswer("WebGPU is not available in this browser, so AI chat is off. Direct excerpts from the closest manuals:", question);
    return;
  }

  let webllm;
  try {
    webllm = await loadWebLLM();
  } catch (error) {
    updateModelInfo();
    appendFallbackAnswer(`The local AI library could not load (${describeError(error)}). Connect to the internet once to cache it, or keep using keyword search. Direct excerpts from the closest manuals:`, question);
    return;
  }

  verifyRuntimeModelList(webllm);
  let resolved;
  try {
    resolved = resolveSelectedModel(webllm);
  } catch (error) {
    updateModelInfo();
    appendFallbackAnswer(`Model ID verification failed (${describeError(error)}). Keyword search and manuals still work.`, question);
    return;
  }

  let cached = false;
  try {
    cached = await webllm.hasModelInCache(resolved.modelId, webllm.prebuiltAppConfig);
  } catch (error) {
    cached = Boolean(state.cachedByTier[state.selectedTier]);
  }

  if (!cached) {
    delete state.cachedByTier[state.selectedTier];
    persistCachedByTier();
    setModelBadgeFromState();
    updateModelControls();
    updateChatModeUI();
    const tier = MODEL_TIERS[state.selectedTier];
    appendFallbackAnswer(`The ${tier.name} model is not downloaded yet. Tap “Download & Cache Model” once while online to enable AI. Direct excerpts from the closest manuals:`, question);
    return;
  }

  state.cachedByTier[state.selectedTier] = resolved.modelId;
  persistCachedByTier();
  setModelBadgeFromState();

  if (state.searchOnly) {
    appendFallbackAnswer("Search-only mode is ON. AI inference is disabled to save battery. Direct excerpts from the closest manuals:", question);
    return;
  }

  const assistant = appendAssistantMessage("Preparing local manual excerpts…");
  let modelLoadFailed = null;

  if (!state.engine || state.loadedModelId !== resolved.modelId) {
    assistant.body.textContent = "Loading the cached model into WebGPU…";
    try {
      await loadSelectedModel();
    } catch (error) {
      modelLoadFailed = error;
    }
  }

  if (modelLoadFailed) {
    assistant.root.remove();
    if (isGpuSessionError(modelLoadFailed)) {
      state.aiNeedsReload = true;
      updateModelInfo();
    }
    if (state.aiNeedsReload) {
      showBanner("The local AI could not start because the graphics device did not respond. Reload the page to try again. Manual excerpts and search still work.", "error");
      appendFallbackAnswer("The local AI could not start because the graphics device did not respond. Reload the page (or tap “Reload Page to Restart AI”) to try again. Direct excerpts from the closest manuals:", question);
    } else {
      showBanner(`The local AI model could not load (${describeError(modelLoadFailed)}). Keyword search and manuals still work offline.`, "error");
      appendFallbackAnswer(`The local AI model could not load (${describeError(modelLoadFailed)}). Direct excerpts from the closest manuals:`, question);
    }
    return;
  }

  if (state.searchOnly) {
    assistant.body.textContent = "Stopped: search-only mode is ON. AI inference is disabled.";
    scrollChat();
    updateModelControls();
    updateChatModeUI();
    return;
  }

  await runLoadedAssistant(question, assistant);
}

function handleChatSubmit(event) {
  event.preventDefault();
  if (state.generating || state.busy) return;
  const question = els.chatInput.value.trim();
  if (!question) {
    els.chatInput.focus();
    return;
  }
  askQuestion(question);
}

/* ---------- PWA service worker and battery hint ---------- */

async function setupServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    setBadge("sw", "Unavailable", "err");
    showBanner("This browser does not support service workers, so offline app caching is unavailable. Keyword search still works after the index loads.", "warn");
    return;
  }
  if (window.location.protocol === "file:") {
    setBadge("sw", "Unavailable", "err");
    showBanner("Open this app through a local server (start-mac.command or start-windows.bat) or GitHub Pages. Browsers block Service Worker caching and local data requests on file:// URLs.", "warn");
    return;
  }
  setBadge("sw", "Registering…", "checking");
  try {
    await navigator.serviceWorker.register("./sw.js", { scope: "./" });
    await navigator.serviceWorker.ready;
    setBadge("sw", "Ready", "ok");
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      setBadge("sw", "Ready", "ok");
    });
  } catch (error) {
    setBadge("sw", "Failed", "err");
    showBanner(`Service Worker could not register (${describeError(error)}). The app still works, but offline caching may not be available. Use a modern browser on localhost or HTTPS.`, "warn");
  }
}

async function watchBattery() {
  if (typeof navigator.getBattery !== "function") return;
  try {
    const battery = await navigator.getBattery();
    const update = () => {
      if (battery.level <= 0.2 && !battery.charging) {
        els.batteryHint.hidden = false;
        els.batteryHint.textContent = `Battery is at ${Math.round(battery.level * 100)}%. Turn on Search-Only mode to save power.`;
      } else {
        els.batteryHint.hidden = true;
        els.batteryHint.textContent = "";
      }
    };
    battery.addEventListener("levelchange", update);
    battery.addEventListener("chargingchange", update);
    update();
  } catch (error) {
    // Battery Status API is optional and unsupported in some browsers.
  }
}

/* ---------- Events and boot ---------- */

function populateModelSelect() {
  const tiers = tiersForMode();
  const currentKey = currentTierKey();
  els.modelSelect.innerHTML = "";
  Object.values(tiers).forEach((tier) => {
    const option = document.createElement("option");
    option.value = tier.key;
    option.textContent = tier.label;
    els.modelSelect.appendChild(option);
  });
  els.modelSelect.value = currentKey;
}

function loadPreferences() {
  state.isMobile = detectMobile();
  state.searchOnly = safeGetStorage(STORAGE_KEYS.searchOnly) === "1";
  const savedTier = safeGetStorage(STORAGE_KEYS.tier);
  state.selectedTier = MODEL_TIERS[savedTier] ? savedTier : (state.isMobile ? "small" : "balanced");
  const savedCpuTier = safeGetStorage(STORAGE_KEYS.cpuTier);
  state.selectedCpuTier = CPU_TIERS[savedCpuTier] ? savedCpuTier : "cpu360";
  try {
    const parsed = JSON.parse(safeGetStorage(STORAGE_KEYS.cachedByTier) || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      state.cachedByTier = parsed;
    }
  } catch (error) {
    state.cachedByTier = {};
  }
  // Keep only well-formed cached tier entries.
  Object.keys(state.cachedByTier).forEach((key) => {
    if (!ALL_TIERS[key] || typeof state.cachedByTier[key] !== "string") {
      delete state.cachedByTier[key];
    }
  });
}

function bindEvents() {
  els.searchInput.addEventListener("input", () => {
    state.query = els.searchInput.value;
    els.searchClear.hidden = state.query.length === 0;
    runSearch();
  });

  els.searchClear.addEventListener("click", () => {
    els.searchInput.value = "";
    state.query = "";
    els.searchClear.hidden = true;
    els.searchInput.focus();
    runSearch();
  });

  els.categoryPills.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-category]");
    if (!button) return;
    state.activeCategory = button.dataset.category;
    els.categoryPills.querySelectorAll(".pill-btn").forEach((pill) => {
      pill.setAttribute("aria-pressed", String(pill === button));
    });
    runSearch();
  });

  els.searchResults.addEventListener("click", (event) => {
    const card = event.target.closest("[data-manual-id]");
    if (card) openManual(card.dataset.manualId);
  });

  els.searchOnlyToggle.addEventListener("change", () => {
    applySearchOnly(els.searchOnlyToggle.checked);
  });

  els.modelSelect.addEventListener("change", handleModelChange);
  els.cacheModelBtn.addEventListener("click", handleCacheClick);
  els.chatForm.addEventListener("submit", handleChatSubmit);

  els.chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (state.generating || state.busy) return;
      if (typeof els.chatForm.requestSubmit === "function") {
        els.chatForm.requestSubmit();
      } else {
        els.chatForm.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      }
    }
  });

  els.quickPrompts.addEventListener("click", (event) => {
    const button = event.target.closest(".quick-btn");
    if (!button || button.disabled || state.generating || state.busy) return;
    const prompt = button.dataset.prompt || button.textContent.trim();
    askQuestion(prompt);
  });

  els.bannerClose.addEventListener("click", hideBanner);
  els.manualModalClose.addEventListener("click", closeManual);
  els.manualModal.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-modal]")) closeManual();
  });
  document.addEventListener("keydown", handleGlobalKeydown);

  window.addEventListener("online", () => {
    if (cpuModeActive()) requestCpuCache();
    maybeBackgroundPreflight();
    announce("Back online.");
  });
  window.addEventListener("offline", () => {
    announce("You are offline. Cached app files and manuals remain available.");
  });
}

function init() {
  cacheElements();
  loadPreferences();
  populateModelSelect();
  bindEvents();

  applySearchOnly(state.searchOnly, { persist: false });
  setModelBadgeFromState();
  updateModelInfo();
  updateModelControls();
  updateChatModeUI();

  setupServiceWorker();
  loadIndex();
  detectWebGPU().then(() => {
    maybeBackgroundPreflight();
  });
  watchBattery();
}

window.runSurvivalAgent = runSurvivalAgent;
window.retrieveChunks = retrieveChunks;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
