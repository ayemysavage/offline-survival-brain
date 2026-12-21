/* Offline Survival Brain — standalone offline PWA logic
 * Zero backend. Keyword search works with no AI and no network.
 * Optional in-browser AI uses Transformers.js with SmolLM2 on the CPU
 * (ONNX Runtime WebAssembly) in a background worker.
 */

const MODEL = {
  id: "onnx-community/SmolLM2-360M-Instruct-ONNX",
  name: "SmolLM2 360M Instruct",
  dtype: "q4f16",
  modelFile: "onnx/model_q4f16.onnx",
  cacheName: "osb-transformers-cache",
  approxSizeMB: 272,
  maxNewTokens: 96
};
const REQUIRED_CACHE_FILES = [
  "config.json",
  "tokenizer.json",
  "tokenizer_config.json",
  MODEL.modelFile
];
const INSUFFICIENT_TEXT = "INSUFFICIENT DATA IN SURVIVAL DATABASE — DO NOT GUESS";
const THINKING_TEXT = "Finding the answer in the manuals… (this can take 30–120 seconds on older devices.)";
const STORAGE_KEYS = {
  searchOnly: "osb.searchOnly"
};
const OLD_STORAGE_KEYS = ["osb.selectedTier", "osb.selectedCpuTier", "osb.cachedByTier"];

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
  "about", "after", "again", "all", "because", "must", "might", "may", "get", "gets",
  "treat", "treats", "treating", "treated", "use", "used", "using", "make", "makes", "making",
  "take", "takes", "taking", "give", "gives", "giving", "keep", "keeps", "keeping", "find", "finds",
  "getting", "got", "stay"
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
  ["outside", "outdoors", "outdoor", "wilderness", "wild", "woods", "forest", "camping", "camp", "exposure", "weather"],
  ["grow", "growing", "garden", "gardens", "gardening", "farmer", "farm", "farming", "crop", "crops", "seed", "seeds", "seedling", "seedlings", "soil", "compost", "composting", "mulch", "harvest", "harvesting", "chicken", "chickens", "hen", "hens", "rabbit", "rabbits", "goat", "goats", "milk", "milking", "bee", "bees", "beekeeping", "honey", "orchard", "fruit", "fruits", "nut", "nuts", "potato", "potatoes", "corn", "maize", "bean", "beans", "legume", "legumes", "grain", "grains", "wheat", "rice", "livestock", "irrigation", "fertilizer", "fertility", "perennial", "perennials", "staple", "staples"],
  ["health", "medicine", "medicines", "medication", "medications", "pharmacy", "prescription", "prescriptions", "chronic", "diabetes", "diabetic", "insulin", "asthma", "inhaler", "dental", "dentist", "tooth", "teeth", "toothache", "gum", "gums", "eye", "eyes", "vision", "ear", "ears", "hearing", "skin", "rash", "scabies", "newborn", "newborns", "childbirth", "midwife", "birth", "disability", "disabilities", "disabled", "elder", "elders", "elderly", "caregiver", "caregivers", "caregiving", "dementia", "wheelchair", "crutch", "crutches", "splint", "splints", "herbal", "herb", "herbs", "remedy", "remedies", "isolation", "quarantine", "mask", "masks"],
  ["well", "wells", "spring", "springs", "groundwater", "rainwater", "gutter", "gutters", "downspout", "downspouts", "catchment", "cistern", "cisterns", "tank", "tanks", "plumbing", "pipe", "pipes", "gravity", "greywater", "graywater", "irrigation", "drip", "sprinkler", "sprinklers", "turbidity", "chlorine", "chlorination", "contamination", "pump", "pumps", "handpump", "handpumps", "faucet", "faucets"],
  ["energy", "firewood", "woodlot", "woodlots", "wood", "charcoal", "briquette", "briquettes", "biogas", "digester", "microhydro", "hydro", "turbine", "turbines", "windmill", "windmills", "heater", "heaters", "furnace", "passive", "thermal", "lamp", "lamps", "lantern", "lanterns", "lighting", "light", "lights", "fuel", "fuels", "propane", "kerosene", "gasoline", "diesel", "chimney", "chimneys", "fireplace", "coppice"],
  ["building", "buildings", "build", "builder", "house", "houses", "home", "homes", "roof", "roofs", "roofing", "leak", "leaks", "window", "windows", "mold", "mould", "earthbag", "cob", "adobe", "masonry", "bamboo", "timber", "framing", "drainage", "drain", "drains", "salvage", "lumber", "weatherize", "weatherizing", "caulk", "draft", "drafts", "rocket", "foundation", "foundations", "plaster", "swale", "swales", "pallet", "pallets", "demolition", "asbestos"],
  ["workshop", "craft", "crafts", "crafting", "vinegar", "salt", "ferment", "fermented", "fermentation", "pickle", "pickles", "pickling", "lime", "mortar", "cement", "concrete", "clay", "pottery", "brick", "bricks", "kiln", "kilns", "blacksmith", "blacksmithing", "forge", "anvil", "metal", "metalwork", "leather", "tanning", "hide", "hides", "candle", "candles", "wax", "waxes", "woodworking", "carve", "carving", "chisel", "joinery", "furniture", "lye", "soapmaking"],
  ["flood", "floods", "floodwater", "flash", "wildfire", "wildfires", "storm", "storms", "blizzard", "blizzards", "hurricane", "hurricanes", "typhoon", "typhoons", "tornado", "tornadoes", "lightning", "thunder", "thunderstorm", "avalanche", "avalanches", "drought", "dust", "compass", "map", "maps", "navigation", "navigate", "bearing", "bearings", "declination", "pace", "terrain", "trail", "trails", "hike", "hiking", "backpack", "backpacking", "river", "rivers", "crossing", "ford", "stream", "streams", "barometer", "forecast", "forecasts", "cloud", "clouds"],
  ["trade", "trading", "barter", "bartering", "market", "markets", "money", "price", "prices", "pricing", "sell", "selling", "buy", "buying", "business", "inventory", "warehouse", "warehouses", "store", "storing", "pest", "pests", "rats", "mice", "rodent", "rodents", "weigh", "weighing", "scale", "scales", "measure", "measuring", "measurement", "measurements", "credit", "debt", "debts", "loan", "loans", "contract", "contracts", "record", "records", "bookkeeping", "ledger", "receipt", "receipts", "livelihood", "income", "profit", "costs", "cost", "savings", "scrip", "currency"],
  ["school", "schools", "teach", "teaching", "teacher", "teachers", "learn", "learning", "learner", "learners", "read", "reading", "write", "writing", "math", "mathematics", "library", "libraries", "book", "books", "literacy", "apprentice", "apprenticeship", "apprenticeships", "student", "students", "lesson", "lessons", "music", "song", "songs", "singing", "sing", "story", "stories", "storytelling", "play", "art", "arts", "history", "oral", "theatre", "theater", "dance", "dancing", "paint", "painting", "drawing", "festival", "festivals", "celebrate", "celebration", "culture", "cultural"],
  ["community", "communities", "neighbor", "neighbors", "neighbour", "neighbours", "neighborhood", "neighbourhood", "rules", "meeting", "meetings", "leader", "leaders", "leadership", "corruption", "abuse", "exploitation", "safeguarding", "safety", "crime", "theft", "steal", "stealing", "police", "mediation", "mediate", "dispute", "disputes", "justice", "restitution", "newcomer", "newcomers", "refugee", "refugees", "inclusion", "inclusive", "burial", "bury", "funeral", "funerals", "death", "dead", "dying", "mourning", "mourn", "cemetery", "grave", "graves", "constitution", "bylaws", "committee", "committees", "vote", "voting", "consent", "volunteer", "volunteers"],
  ["sew", "sewing", "sewn", "stitch", "stitches", "stitching", "fabric", "fabrics", "textile", "textiles", "wool", "woolen", "sheep", "shearing", "shear", "spin", "spinning", "spindle", "spindles", "yarn", "fiber", "fibers", "fibre", "fibres", "flax", "cotton", "hemp", "nettle", "dye", "dyes", "dyeing", "mordant", "mordants", "laundry", "bedding", "quilt", "quilts", "mattress", "mattresses", "basket", "baskets", "basketry", "net", "nets", "netting", "weave", "weaving", "loom", "knit", "knitting", "crochet", "felt", "felting", "fleece", "carding", "thread", "needle", "needles", "mend", "mending", "patch", "patches"],
  ["thrive", "thriving", "collapse", "collapsed", "society", "societies", "survive", "survival", "prepared", "preparedness", "prepping", "prepper", "roadmap", "self-sufficient", "homestead", "homesteading", "resilience", "resilient", "sustainable", "sustainability", "priority", "priorities", "checklist", "checklists", "beginner", "beginners", "foundations"]
];

// Emergency and everyday phrases that should point at the right guide even
// when the manuals use different words. These terms get a strong weight, but
// never replace the exact words the user typed.
const QUERY_PHRASE_GROUPS = [
  { pattern: /\b(passed out|pass out|fainted|fainting|unconscious|unresponsive|blacked out)\b/, terms: ["unconscious", "unresponsive", "fainting", "recovery", "breathing", "cpr", "airway", "rescue"] },
  { pattern: /\b(broken|break|broke|fractured|snapped|injured)\s+(arm|arms|leg|legs|wrist|ankle|bone|bones|rib|ribs|hip|shoulder|limb|limbs|finger|fingers|toe|toes)\b/, terms: ["splint", "splints", "sling", "slings", "fracture", "fractures", "broken", "bone", "bones", "swelling", "numbness", "cast", "forearm", "injury"] },
  { pattern: /\b(concussion|head injury|head trauma|hit (on|in) the head|blow to the head)\b/, terms: ["concussion", "head", "injury", "splints", "splint", "sling", "confusion", "vomiting", "neck", "back"] },
  { pattern: /\b(deep cut|knife cut|cut hand|hand cut|cut myself|cut my (hand|finger|arm|leg|foot)|deep wound|stab wound|glass cut)\b/, terms: ["bleeding", "wound", "wounds", "pressure", "tourniquet", "dressing", "bandage", "laceration", "trauma", "heavy"] },
  { pattern: /\b(cut|cuts|cutting|sliced|slashed)\b.{0,25}\b(hand|hands|finger|fingers|arm|arms|leg|legs|foot|feet|head|face|deep|knife|glass)\b/, terms: ["bleeding", "wound", "wounds", "pressure", "tourniquet", "dressing", "bandage", "laceration", "trauma"] },
  { pattern: /\b(heavy bleeding|bleeding heavily|severe bleeding|bleeding a lot|bleeding won't stop|won't stop bleeding)\b/, terms: ["bleeding", "bleed", "wound", "pressure", "tourniquet", "dressing", "trauma"] },
  { pattern: /\b(allergic reaction|anaphylaxis|anaphylactic|severe allergy|swollen throat|throat swelling|throat closing)\b/, terms: ["anaphylaxis", "allergic", "epinephrine", "hives", "swelling", "breathing", "airway", "wounds"] },
  { pattern: /\b(electric shock|electrocuted|electrocution|electrical shock)\b/, terms: ["burns", "burn", "electrical", "electrocution", "shock", "unconscious", "breathing", "cpr"] },
  { pattern: /\b(electric|electrical|electrocution)\b.{0,15}\b(burn|burns|shock|injury)\b/, terms: ["burns", "burn", "electrical", "electrocution", "shock", "unconscious", "breathing", "cpr"] },
  { pattern: /\b(stroke|face droop|arm weakness|trouble speaking|slurred speech)\b/, terms: ["stroke", "droop", "weakness", "speaking", "sudden", "face", "arm", "brain"] },
  { pattern: /\b(baby|infant|newborn|child|kid)\b.{0,25}\b(not breathing|stopped breathing|choking|choke|lifeless|blue lips|turning blue)\b/, terms: ["cpr", "choking", "infant", "baby", "breathing", "airway", "rescue"] },
  { pattern: /\b(latrine|outhouse|pit toilet|human waste|feces|poop)\b/, terms: ["sanitation", "latrine", "toilet", "waste", "hygiene", "soap", "disposal"] },
  { pattern: /\b(generator fumes|fumes from (a |the )?generator|carbon monoxide|charcoal indoors|generator indoors|generator inside|generator in the house)\b/, terms: ["carbon", "monoxide", "co", "detector", "ventilation", "generator", "fumes", "poisoning"] },
  { pattern: /\b(build|make|start|light|kindle)\b.{0,20}\b(fire|campfire|stove)\b/, terms: ["fire", "campfire", "tinder", "kindling", "ignite", "flame", "firewood", "safety", "making", "stove"] },
  { pattern: /\b(build|building|construct|make)\b.{0,20}\b(house|home|cabin|hut|shelter|dwelling)\b/, terms: ["natural", "earthbag", "earth", "stone", "masonry", "cob", "adobe", "timber", "bamboo", "roof", "foundation", "drainage", "building", "home", "house", "shelter"] },
  { pattern: /\b(fix|repair|patch|leaky|leaking|leak|replace)\b.{0,20}\b(roof|roofs|shingle|shingles|flashing|gutter|gutters)\b|\b(roof|roofs)\b.{0,20}\b(leak|leaks|leaky|leaking|repair|fix|patch)\b/, terms: ["roof", "leaks", "leak", "leaky", "mold", "mould", "flashing", "shingles", "gutter", "gutters", "ceiling", "attic", "window"] },
  { pattern: /\b(store|storing|storage|keep|keeping|preserve)\b.{0,25}\b(food|meat|grain|vegetables|harvest|leftovers)\b/, terms: ["storage", "preserve", "preservation", "canning", "cellar", "root", "fridge", "spoil", "drying", "dry", "food"] }
];

const state = {
  index: null,
  manualById: new Map(),
  chunksByManual: new Map(),
  searchChunks: [],
  keyDocFreq: new Map(),
  chunkCount: 0,
  query: "",
  activeCategory: "all",
  searchOnly: false,
  modelCached: false,
  worker: null,
  workerReady: false,
  loadingModel: false,
  loadPromise: null,
  pendingLoad: null,
  generating: false,
  busy: false,
  requestId: 0,
  pendingRequest: null,
  lastFocused: null
};

const els = {};

function byId(id) {
  return document.getElementById(id);
}

function cacheElements() {
  els.badgeSw = byId("badge-sw");
  els.statusSw = byId("status-sw");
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
  els.categorySelect = byId("category-select");
  els.searchMeta = byId("search-meta");
  els.searchResults = byId("search-results");
  els.searchEmpty = byId("search-empty");
  els.indexError = byId("index-error");
  els.aiEyebrow = byId("ai-eyebrow");
  els.aiReadyPill = byId("ai-ready-pill");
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

function announce(message) {
  if (!els.srAnnounce) return;
  els.srAnnounce.textContent = "";
  window.setTimeout(() => {
    els.srAnnounce.textContent = message;
  }, 30);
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
  // Avoid false matches: "woods" is a forest, "armed" is not an arm, and
  // "passed" is not a pass through a mountain.
  if (word === "woods" || word === "armed" || word === "passed") return word;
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
  const normalized = normalizeText(query);
  const seenSignatures = new Set();
  const terms = [];
  const addTerm = (term, kind) => {
    // Singular and plural forms in a synonym group share the same key shape.
    // Add each shape once so a word like "eye" is not counted again as "eyes".
    const signature = Array.from(tokenKeys(term)).sort().join("|");
    if (!signature || seenSignatures.has(signature)) return;
    seenSignatures.add(signature);
    terms.push({ term, kind });
  };
  tokens.forEach((token) => addTerm(token, "exact"));
  QUERY_PHRASE_GROUPS.forEach((rule) => {
    if (!rule.pattern.test(normalized)) return;
    rule.terms.forEach((term) => addTerm(term, "intent"));
  });
  tokens.forEach((token) => {
    const keys = tokenKeys(token);
    QUERY_TERM_GROUPS.forEach((group) => {
      if (!group.some((term) => keysOverlap(tokenKeys(term), keys))) return;
      group.forEach((term) => addTerm(term, "related"));
    });
  });
  // Match content words in order with up to two words between them, so a
  // phrase still counts inside a full question such as "how do I ...".
  const phraseRegex = tokens.length > 1
    ? new RegExp(`\\b${tokens.map(escapeRegExp).join("\\s+(?:[a-z0-9]+\\s+){0,2}")}\\b`, "i")
    : null;
  return {
    tokens,
    terms,
    expansionTerms: terms.filter((entry) => entry.kind !== "exact").map((entry) => entry.term),
    phraseRegex
  };
}

function formatMB(value) {
  const number = Number(value);
  return Number.isFinite(number) ? `${Math.round(number)} MB` : "size unknown";
}

/* ---------- Badges, banner, mode ---------- */

function setBadge(which, value, stateName) {
  const map = {
    sw: [els.badgeSw, els.statusSw],
    model: [els.badgeModel, els.statusModel]
  };
  const pair = map[which];
  if (!pair || !pair[0] || !pair[1]) return;
  pair[0].dataset.state = stateName;
  pair[1].textContent = value;
}

function setModelBadgeFromState() {
  if (state.loadingModel) {
    setBadge("model", "Loading…", "checking");
    return;
  }
  if (state.workerReady) {
    setBadge("model", state.modelCached ? "Cached & Loaded" : "Loaded (not saved)", state.modelCached ? "ok" : "warn");
    return;
  }
  setBadge("model", state.modelCached ? "Cached" : "Not Downloaded", state.modelCached ? "ok" : "warn");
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
    ? "On. AI is off to save battery."
    : "Turns off the AI to save battery.";
  if (opts.persist !== false) {
    safeSetStorage(STORAGE_KEYS.searchOnly, state.searchOnly ? "1" : "0");
  }
  if (state.searchOnly) {
    if (state.generating || state.loadingModel || state.pendingLoad || state.pendingRequest) {
      cancelWorkerWork("Search only is on. AI is off.");
      state.generating = false;
    } else if (state.worker) {
      terminateWorker();
    }
    els.progressWrap.hidden = true;
  }
  updateModelInfo();
  updateModelControls();
  updateChatModeUI();
  setModelBadgeFromState();
  if (!state.searchOnly && opts.persist !== false) {
    detectModelCache().then((cached) => {
      if (cached === state.modelCached) return;
      state.modelCached = cached;
      setModelBadgeFromState();
      updateModelInfo();
      updateModelControls();
      updateChatModeUI();
    });
  }
  announce(state.searchOnly ? "Search only is on. AI is off." : "Search only is off.");
}

/* ---------- CPU model cache and worker ---------- */

function friendlyModelError(error) {
  if (isAbortError(error)) return "Stopped";
  const text = String((error && error.message) || error || "").toLowerCase();
  if (/quota|storage|space/.test(text)) return "This browser does not have enough free space for the AI model";
  if (/memory|out of bounds|alloc|oom|out of memory/.test(text)) return "The AI model ran out of memory in this browser";
  if (/403|404|fetch|network|load failed|download|offline|failed to fetch/.test(text)) return "Could not download the AI model. Connect to the internet once and try again";
  return `The AI model hit an error (${describeError(error)})`;
}

async function detectModelCache() {
  if (!("caches" in window)) return false;
  try {
    const cache = await caches.open(MODEL.cacheName);
    for (const file of REQUIRED_CACHE_FILES) {
      const url = `https://huggingface.co/${MODEL.id}/resolve/main/${file}`;
      const hit = await cache.match(url);
      if (!hit) return false;
    }
    return true;
  } catch (error) {
    return false;
  }
}

function setProgress(percent, label, detail) {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  els.progressWrap.hidden = false;
  els.modelProgress.value = value;
  els.progressPercent.textContent = `${Math.round(value)}%`;
  els.progressLabel.textContent = label || "Preparing AI model…";
  els.progressDetail.textContent = detail || "";
}

function terminateWorker() {
  if (state.worker) {
    try {
      state.worker.terminate();
    } catch (error) {
      // Terminating an already stopped worker is harmless.
    }
  }
  state.worker = null;
  state.workerReady = false;
}

function cancelWorkerWork(reason) {
  const error = new Error(reason || "Stopped.");
  error.name = "AbortError";
  const pendingLoad = state.pendingLoad;
  const pendingRequest = state.pendingRequest;
  state.pendingLoad = null;
  state.pendingRequest = null;
  terminateWorker();
  state.loadingModel = false;
  if (pendingLoad) pendingLoad.reject(error);
  if (pendingRequest) pendingRequest.reject(error);
}

function stopGeneration() {
  if (!state.generating && !state.pendingRequest) return;
  cancelWorkerWork("Stopped.");
  state.generating = false;
  updateModelInfo();
  updateModelControls();
  updateChatModeUI();
  setModelBadgeFromState();
  announce("AI generation stopped.");
}

function handleWorkerMessage(event) {
  const message = event.data || {};
  if (message.type === "progress") {
    if (!state.loadingModel) return;
    const percent = Math.max(0, Math.min(100, Number(message.percent) || 0));
    if (state.modelCached) {
      setProgress(percent, "Loading saved AI model", "Reading the AI model from this browser…");
    } else {
      const loadedMB = Math.round((Number(message.loaded) || 0) / 1048576);
      const totalMB = Math.round((Number(message.total) || 0) / 1048576);
      const label = percent >= 99 ? "Starting AI model" : "Downloading AI model (one time)";
      setProgress(percent, label, `${loadedMB} MB of ${totalMB} MB — keep this page open.`);
    }
    return;
  }
  if (message.type === "ready") {
    const pending = state.pendingLoad;
    state.pendingLoad = null;
    if (pending) pending.resolve(Boolean(message.alreadyLoaded));
    return;
  }
  if (message.type === "token") {
    const pending = state.pendingRequest;
    if (!pending || pending.id !== message.requestId) return;
    const delta = typeof message.text === "string" ? message.text : "";
    pending.text += delta;
    if (typeof pending.onToken === "function") pending.onToken(delta, pending.text);
    return;
  }
  if (message.type === "done") {
    const pending = state.pendingRequest;
    if (!pending || pending.id !== message.requestId) return;
    state.pendingRequest = null;
    pending.resolve(typeof message.text === "string" ? message.text : pending.text);
    return;
  }
  if (message.type === "error") {
    const error = new Error(message.message || "The AI model hit an error.");
    if (message.phase === "load") {
      const pending = state.pendingLoad;
      state.pendingLoad = null;
      if (pending) pending.reject(error);
    } else if (message.phase === "generate") {
      const pending = state.pendingRequest;
      if (pending && pending.id === message.requestId) {
        state.pendingRequest = null;
        pending.reject(error);
      }
    }
  }
}

function ensureWorker() {
  if (state.worker) return state.worker;
  const worker = new Worker("./ai-worker.js", { type: "module" });
  worker.addEventListener("message", handleWorkerMessage);
  worker.addEventListener("error", (event) => {
    const message = event && event.message ? event.message : "The AI stopped.";
    const error = new Error(message);
    const pendingLoad = state.pendingLoad;
    const pendingRequest = state.pendingRequest;
    state.pendingLoad = null;
    state.pendingRequest = null;
    terminateWorker();
    state.loadingModel = false;
    if (pendingLoad) pendingLoad.reject(error);
    if (pendingRequest) pendingRequest.reject(error);
    updateModelInfo();
    updateModelControls();
    updateChatModeUI();
    setModelBadgeFromState();
  });
  state.worker = worker;
  return worker;
}

function loadModel() {
  if (state.workerReady) return Promise.resolve(false);
  if (state.loadPromise) return state.loadPromise;
  if (state.searchOnly) return Promise.reject(new Error("Search only is on. Turn it off to use the AI."));

  state.loadingModel = true;
  els.progressWrap.hidden = false;
  if (state.modelCached) {
    setProgress(0, "Loading saved AI model", "Reading the AI model from this browser…");
  } else {
    setProgress(0, "Preparing AI model", `Downloading the AI model (about ${MODEL.approxSizeMB} MB)…`);
  }
  updateModelInfo();
  updateModelControls();
  updateChatModeUI();
  setModelBadgeFromState();

  state.loadPromise = new Promise((resolve, reject) => {
    state.pendingLoad = { resolve, reject };
    try {
      const worker = ensureWorker();
      worker.postMessage({ type: "load", modelId: MODEL.id, dtype: MODEL.dtype });
    } catch (error) {
      state.pendingLoad = null;
      reject(error);
    }
  }).then(async (alreadyLoaded) => {
    state.workerReady = true;
    state.loadingModel = false;
    const cachedNow = await detectModelCache();
    state.modelCached = cachedNow;
    if (cachedNow) {
      setProgress(100, "AI model ready", "The AI model is ready and saved for offline use.");
      announce("The AI model is ready.");
    } else {
      setProgress(100, "AI model ready (not saved offline)", "The model loaded for now, but this browser could not save it. Free up space and try again for offline use.");
      showBanner("The AI model loaded, but this browser could not save it. Free up space and tap the button again.", "warn");
    }
    return !alreadyLoaded;
  }).catch((error) => {
    state.loadingModel = false;
    state.workerReady = false;
    if (!isAbortError(error)) {
      terminateWorker();
      els.progressWrap.hidden = false;
      els.progressLabel.textContent = "Could not load the AI model";
      els.progressDetail.textContent = `${friendlyModelError(error)}.`;
    }
    throw error;
  }).finally(() => {
    state.loadPromise = null;
    state.pendingLoad = null;
    state.loadingModel = false;
    setModelBadgeFromState();
    updateModelInfo();
    updateModelControls();
    updateChatModeUI();
  });
  return state.loadPromise;
}

function generateWithWorker(messages, onToken) {
  if (!state.workerReady || !state.worker) return Promise.reject(new Error("The AI model is not loaded."));
  const id = ++state.requestId;
  return new Promise((resolve, reject) => {
    state.pendingRequest = { id, resolve, reject, onToken, text: "" };
    try {
      state.worker.postMessage({ type: "generate", requestId: id, messages, maxNewTokens: MODEL.maxNewTokens });
    } catch (error) {
      state.pendingRequest = null;
      reject(error);
    }
  });
}

function updateModelInfo() {
  if (!els.modelInfo) return;
  let status = `Not downloaded. The model is about ${MODEL.approxSizeMB} MB. Download it once while online.`;
  if (state.loadingModel) {
    status = state.modelCached ? "Loading the saved AI model…" : "Downloading the AI model and saving it for offline use…";
  } else if (state.workerReady) {
    status = state.modelCached ? "Ready. The AI model is saved and works offline." : "Loaded for now, but this browser could not save it.";
  } else if (state.modelCached) {
    status = "Saved in this browser. Tap Load saved AI model, or just ask a question.";
  }
  els.modelInfo.textContent = status;
}

function updateModelControls() {
  if (!els.cacheModelBtn) return;
  const idle = !state.loadingModel && !state.generating && !state.busy;
  const loaded = state.workerReady;
  const cached = state.modelCached;

  els.cacheModelBtn.disabled = state.searchOnly || !idle || loaded;

  let buttonText = "Download AI model";
  if (state.searchOnly) {
    buttonText = "AI is off";
  } else if (state.loadingModel) {
    buttonText = cached ? "Loading…" : "Downloading…";
  } else if (state.generating || state.busy) {
    buttonText = "Please wait…";
  } else if (loaded && cached) {
    buttonText = "AI model ready";
  } else if (loaded) {
    buttonText = "AI model ready (not saved)";
  } else if (cached) {
    buttonText = "Load saved AI model";
  }
  els.cacheModelBtn.textContent = buttonText;

  if (state.searchOnly) {
    els.cacheModelBtn.title = "Turn off Search only to use the AI.";
  } else if (state.loadingModel) {
    els.cacheModelBtn.title = state.modelCached ? "The saved AI model is loading." : "The AI model is downloading and saving for offline use.";
  } else if (state.generating || state.busy) {
    els.cacheModelBtn.title = "Wait for the current answer to finish.";
  } else if (loaded && cached) {
    els.cacheModelBtn.title = "The AI model is ready and works offline.";
  } else if (loaded) {
    els.cacheModelBtn.title = "Loaded for now. Free up space to save it for offline use.";
  } else if (cached) {
    els.cacheModelBtn.title = "Load the saved AI model. No download is needed.";
  } else {
    els.cacheModelBtn.title = `Download the AI model (about ${MODEL.approxSizeMB} MB) once while online.`;
  }

  if (!state.loadingModel) {
    els.modelCacheNote.classList.remove("is-ready");
    if (loaded && cached) {
      els.modelCacheNote.textContent = "Ready offline. Answers can take a minute on older devices.";
      els.modelCacheNote.classList.add("is-ready");
    } else if (loaded) {
      els.modelCacheNote.textContent = "The model is loaded for now, but this browser could not save it. Free up space and tap the button again for offline use.";
    } else if (cached) {
      els.modelCacheNote.textContent = "Saved in this browser. It loads when you ask a question.";
      els.modelCacheNote.classList.add("is-ready");
    } else {
      els.modelCacheNote.textContent = `The AI is optional (about ${MODEL.approxSizeMB} MB). Download it once while online, then it works offline. Search works without it.`;
    }
  }

  els.quickPrompts.querySelectorAll(".quick-btn").forEach((button) => {
    button.disabled = state.generating || state.busy || state.loadingModel;
  });
  els.chatSendBtn.disabled = state.loadingModel || (state.busy && !state.generating);
}

function updateChatModeUI() {
  if (!els.chatInput || !els.chatSendBtn || !els.chatHint) return;
  const cached = state.modelCached;
  const loaded = state.workerReady;
  let placeholder = "Ask a survival question…";
  let sendLabel = "Ask";
  let hint = "The AI answers only from the manuals. If the manuals do not cover your question, it says so instead of guessing.";

  if (state.searchOnly) {
    placeholder = "Search manuals instead…";
    sendLabel = "Search";
    hint = "Search only is on. AI is off. Tap Search to see matching manual pages.";
  } else if (state.loadingModel) {
    sendLabel = "Wait…";
    hint = cached
      ? "Loading the saved AI model. Keep this page open."
      : `Downloading the AI model once (about ${MODEL.approxSizeMB} MB). Keep this page open.`;
  } else if (state.generating) {
    sendLabel = "Stop";
    hint = "Writing a short answer. This can take 30–120 seconds on older devices. Tap Stop to cancel.";
  } else if (state.busy) {
    sendLabel = "Wait…";
  } else if (loaded) {
    hint = "The AI is ready. Answers come only from the manuals. Check the exact text shown under each answer.";
  } else if (cached) {
    hint = "The saved AI model loads on your first question. This can take a moment.";
  } else {
    hint = `Download the AI model once while online to turn on the AI (about ${MODEL.approxSizeMB} MB). Until then, questions show matching manual pages. If the manuals do not cover a question, the AI says so instead of guessing.`;
  }

  els.chatInput.placeholder = placeholder;
  els.chatSendBtn.textContent = sendLabel;
  els.chatHint.textContent = hint;
}

async function handleCacheClick() {
  if (state.searchOnly) {
    showBanner("Search only is on. Turn it off to use the AI.", "info");
    return;
  }
  if (state.loadingModel || state.busy || state.generating) return;
  if (state.workerReady) return;

  try {
    hideBanner();
    if (!state.modelCached && navigator.onLine === false) {
      throw new Error("Offline and the model is not cached yet.");
    }
    await loadModel();
    if (state.searchOnly) return;
    if (state.modelCached) {
      els.modelCacheNote.textContent = "Ready offline. Answers can take a minute on older devices.";
      els.modelCacheNote.classList.add("is-ready");
      hideBanner();
    } else {
      els.modelCacheNote.textContent = "The model is loaded for now, but this browser could not save it. Free up space and tap the button again for offline use.";
      els.modelCacheNote.classList.remove("is-ready");
    }
    updateModelControls();
    updateChatModeUI();
    updateModelInfo();
  } catch (error) {
    if (isAbortError(error)) return;
    const problem = friendlyModelError(error);
    els.modelCacheNote.textContent = "AI model not ready. Search still works offline.";
    els.modelCacheNote.classList.remove("is-ready");
    showBanner(`Could not download or load the AI model: ${problem}. Search still works.`, "error");
    els.progressWrap.hidden = false;
    els.progressLabel.textContent = "Could not load the AI model";
    els.progressDetail.textContent = `${problem}.`;
    updateModelControls();
    updateChatModeUI();
    updateModelInfo();
  }
}



/* ---------- Index loading and search ---------- */

async function loadIndex() {
  try {
    const response = await fetch("./data/survival-index.json", { cache: "no-store" });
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

    // Count how many sections use each word. Rare words are stronger search
    // signals than common words such as "stop", "make", or "build".
    state.keyDocFreq = new Map();
    state.chunkCount = state.searchChunks.length;
    state.searchChunks.forEach((chunk) => {
      const keys = new Set([
        ...chunk._titleKeys,
        ...chunk._sectionKeys,
        ...chunk._keywordKeys,
        ...chunk._textKeyCounts.keys()
      ]);
      keys.forEach((key) => {
        state.keyDocFreq.set(key, (state.keyDocFreq.get(key) || 0) + 1);
      });
    });

    const manualCount = data.manual_count || data.manuals.length;
    els.searchInput.placeholder = `Search ${manualCount} manuals: bleeding, bleach drops, snakebite…`;
    els.footerStorage.textContent = `${manualCount} manuals · ${data.categories.length} categories`;
    els.indexError.hidden = true;
    renderCategoryFilter();
    runSearch();
  } catch (error) {
    showIndexError(error);
  }
}

function showIndexError() {
  els.searchResults.innerHTML = "";
  els.searchEmpty.hidden = true;
  els.indexError.hidden = false;
  els.indexError.textContent = "Could not load the survival manuals. Refresh the page and try again.";
  els.searchMeta.textContent = "Manuals unavailable.";
}

function renderCategoryFilter() {
  if (!state.index || !els.categorySelect) return;
  els.categorySelect.innerHTML = "";
  const addOption = (id, label) => {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = label;
    els.categorySelect.appendChild(option);
  };
  addOption("all", `All manuals (${state.index.manual_count || state.index.manuals.length})`);
  state.index.categories.forEach((category) => {
    addOption(category.id, `${category.name} (${category.guide_count})`);
  });
  const hasActive = state.activeCategory === "all"
    || state.index.categories.some((category) => category.id === state.activeCategory);
  if (!hasActive) state.activeCategory = "all";
  els.categorySelect.value = state.activeCategory;
}

function termRarity(keys) {
  // Rarer words get a larger weight. If any form of the word is rare, use that.
  let docFreq = state.chunkCount || 1;
  for (const key of keys) {
    const value = state.keyDocFreq.get(key);
    if (typeof value === "number" && value < docFreq) docFreq = value;
  }
  return Math.log(1 + (state.chunkCount || 1) / (1 + docFreq));
}

function scoreChunk(chunk, queryInfo) {
  if (!queryInfo.terms.length) return { score: 0, originalHits: 0 };
  let exactScore = 0;
  let intentScore = 0;
  let relatedScore = 0;
  let originalHits = 0;
  let matchedOriginals = 0;
  let matchedIntents = 0;

  for (const entry of queryInfo.terms) {
    const keys = tokenKeys(entry.term);
    let textHits = 0;
    for (const key of keys) textHits += chunk._textKeyCounts.get(key) || 0;

    let hit = 0;
    if (keysOverlap(keys, chunk._titleKeys)) hit += 6;
    if (keysOverlap(keys, chunk._sectionKeys)) hit += 3;
    if (keysOverlap(keys, chunk._keywordKeys)) hit += 2;
    if (textHits > 0) hit += Math.min(textHits, 6);
    if (!hit) continue;
    const value = hit * termRarity(keys);

    if (entry.kind === "exact") {
      exactScore += value;
      originalHits += 1;
      matchedOriginals += 1;
    } else if (entry.kind === "intent") {
      // Strong terms from a known urgent phrase. Capped so one repeated word
      // cannot swamp the exact words the user typed.
      intentScore += Math.min(value, 24);
      matchedIntents += 1;
    } else {
      // Broad synonyms only refine the order of stronger matches.
      relatedScore += Math.min(value, 22) * 0.35;
    }
  }

  if (matchedOriginals) {
    exactScore += matchedOriginals * matchedOriginals * 2;
    if (queryInfo.tokens.length && matchedOriginals === queryInfo.tokens.length) exactScore += 8;
  }
  if (matchedIntents) intentScore += matchedIntents * 1.5;

  let phraseBonus = 0;
  if (queryInfo.phraseRegex) {
    if (queryInfo.phraseRegex.test(chunk._titleLower)) phraseBonus += 8;
    if (queryInfo.phraseRegex.test(chunk._sectionLower)) phraseBonus += 4;
    if (queryInfo.phraseRegex.test(chunk._textLower)) phraseBonus += 6;
  }

  const core = exactScore + intentScore;
  // A section that only matches broad synonyms falls below sections with exact
  // words or a known urgent phrase, but still answers pure synonym questions
  // such as "hungry" when no section uses that word.
  const score = core > 0
    ? core + Math.min(relatedScore * 0.3, core * 0.5) + phraseBonus
    : relatedScore * 0.5;
  return { score, originalHits, coreHit: core > 0 };
}

function byRankValue(a, b) {
  return (b.value - a.value) || (a.chunk._order - b.chunk._order);
}

function retrieveChunks(query, limit) {
  const max = typeof limit === "number" ? limit : 3;
  const queryInfo = buildQueryInfo(query);
  if (!queryInfo.tokens.length || !state.searchChunks.length) return [];

  const hits = [];
  const coreHits = [];
  for (const chunk of state.searchChunks) {
    const result = scoreChunk(chunk, queryInfo);
    if (result.score > 0) {
      const hit = { chunk, value: result.score };
      hits.push(hit);
      if (result.coreHit) coreHits.push(hit);
    }
  }
  if (!hits.length) return [];

  // Prefer sections with exact words or a known urgent phrase. Broad
  // synonyms are used when nothing stronger exists, and still fill more
  // sections from the top guide for the AI.
  const candidates = coreHits.length ? coreHits : hits;
  candidates.sort(byRankValue);
  hits.sort(byRankValue);
  const topScore = candidates[0].value;
  const close = candidates.filter((hit) => hit.value >= topScore * 0.22);
  const topManual = close[0].chunk.manual_id;
  const pool = close.slice(0, Math.max(1, max - 2));
  const seen = new Set(pool.map((hit) => hit.chunk.id));
  for (const hit of hits) {
    if (pool.length >= max) break;
    if (hit.chunk.manual_id !== topManual || seen.has(hit.chunk.id)) continue;
    if (hit.value < topScore * 0.08) break;
    pool.push(hit);
    seen.add(hit.chunk.id);
  }
  return pool.slice(0, max).map((hit) => ({ ...hit.chunk, _score: Math.round(hit.value * 10) / 10 }));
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
  const hits = retrieveChunks(query, 8);
  if (hits.length <= 2) return hits;
  // Two excerpts keep the CPU prompt short and answers faster on older devices.
  // Prefer a second section from the top manual before an unrelated manual.
  const top = hits[0];
  const sameManual = hits.slice(1).filter((chunk) => chunk.manual_id === top.manual_id);
  const actionChunk = sameManual.find((chunk) => /^do this now$/i.test(String(chunk.section || "").trim()))
    || sameManual.find((chunk) => /\bdo this now\b/i.test(String(chunk.section || "")))
    || sameManual[0];
  // Put action steps first for a "what should I do" question when the top
  // section was background or limits.
  if (actionChunk && !/\bdo this now\b/i.test(String(top.section || ""))) {
    return [actionChunk, top];
  }
  return [top, actionChunk || hits[1]];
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
  let scored = [];

  if (query && tokens.length) {
    const hits = [];
    const coreHits = [];
    for (const chunk of state.searchChunks) {
      if (state.activeCategory !== "all" && chunk.category !== state.activeCategory) continue;
      const result = scoreChunk(chunk, queryInfo);
      if (result.score > 0) {
        const hit = { chunk, value: result.score };
        hits.push(hit);
        if (result.coreHit) coreHits.push(hit);
      }
    }
    const candidates = coreHits.length ? coreHits : hits;
    if (candidates.length) {
      // Keep close matches only, so a weak match does not fill the list.
      candidates.sort(byRankValue);
      const topScore = candidates[0].value;
      scored = candidates.filter((item) => item.value >= topScore * 0.22);
    }
  }
  els.searchResults.innerHTML = "";
  els.indexError.hidden = true;

  if (!query) {
    renderBrowseResults();
    return;
  }

  if (!tokens.length) {
    els.searchEmpty.hidden = false;
    els.searchEmpty.textContent = "Type a word to search the manuals, such as bleeding, bleach, fire, seeds, toothache, or CPR.";
    els.searchMeta.textContent = "No searchable words in the question.";
    return;
  }

  const activeCategory = state.activeCategory === "all"
    ? null
    : state.index.categories.find((category) => category.id === state.activeCategory);
  const categoryLabel = activeCategory ? ` in ${activeCategory.name}` : "";
  const display = scored.slice(0, 50);
  const total = scored.length;

  els.searchMeta.textContent = total
    ? `${total} match${total === 1 ? "" : "es"} for “${query}”${categoryLabel}${total > display.length ? ` · top ${display.length}` : ""}`
    : `No matches for “${query}”${categoryLabel}`;

  if (!total) {
    els.searchEmpty.hidden = false;
    els.searchEmpty.textContent = `No manual sections matched “${query}”. Try fewer or simpler words, for example “bleeding”, “bleach”, “water”, “seeds”, “toothache”, or “CPR”.`;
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
  els.searchMeta.textContent = `${manuals.length} manual${manuals.length === 1 ? "" : "s"} in ${label} · tap a manual to read it`;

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

function renderAnswerExcerpts(root, chunks, startOpen) {
  const shown = pickTopPair(chunks);
  if (!shown.length) return;
  const details = document.createElement("details");
  details.className = "msg-sources msg-cpu-excerpts";
  details.open = Boolean(startOpen);
  const summary = document.createElement("summary");
  summary.textContent = "Exact manual text used (check this)";
  const note = document.createElement("p");
  note.className = "fallback-note";
  note.textContent = "The AI can miss or mix up details. Check this exact text or open the manual.";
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

/* ---------- PWA service worker and battery hint ---------- */

async function setupServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    setBadge("sw", "Unavailable", "err");
    showBanner("This browser cannot save the app for offline use. Search still works after the manuals load.", "warn");
    return;
  }
  if (window.location.protocol === "file:") {
    setBadge("sw", "Unavailable", "err");
    showBanner("Open the app from its web address to use it offline.", "warn");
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
    showBanner("Offline saving is not ready. The app still works, but it may need a connection.", "warn");
  }
}

async function watchBattery() {
  if (typeof navigator.getBattery !== "function") return;
  try {
    const battery = await navigator.getBattery();
    const update = () => {
      if (battery.level <= 0.2 && !battery.charging) {
        els.batteryHint.hidden = false;
        els.batteryHint.textContent = `Battery is at ${Math.round(battery.level * 100)}%. Turn on Search only to save power.`;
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

function cleanExcerptText(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    if (/^\s*\|/.test(lines[i])) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        rows.push(lines[i].trim());
        i += 1;
      }
      const cells = rows.map((row) => row.replace(/^\||\|$/g, "").split("|").map((cell) => cell.replace(/\*\*|__|`/g, "").trim()));
      const header = cells[0] || [];
      for (let r = 1; r < cells.length; r += 1) {
        if (cells[r].every((cell) => /^:?-+:?$/.test(cell))) continue;
        const parts = [];
        for (let c = 1; c < header.length; c += 1) {
          if (cells[r][c]) parts.push(`${cells[r][c]} of ${header[c]}`);
        }
        if (!parts.length) continue;
        const amount = cells[r][0];
        if (/water/i.test(header[0] || "")) {
          out.push(`To treat ${amount} of water: add ${parts.join(", or ")}.`);
        } else {
          out.push(`${amount}: ${parts.join("; ")}.`);
        }
      }
      continue;
    }
    const line = lines[i].replace(/\*\*|__|`/g, "").replace(/^#{1,6}\s*/, "").trim();
    if (!line) {
      if (out.length && out[out.length - 1] !== "") out.push("");
    } else if (!/^[-|: ]+$/.test(line)) {
      out.push(line);
    }
    i += 1;
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function splitExcerptBlocks(text) {
  return cleanExcerptText(text)
    .split(/\n\s*\n/)
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function buildFocusedExcerpt(chunks, queryWords, maxChars) {
  const allBlocks = [];
  chunks.forEach((chunk, chunkIndex) => {
    splitExcerptBlocks(chunk.text).forEach((text, blockIndex) => {
      allBlocks.push({ chunkIndex, blockIndex, text, lower: text.toLowerCase(), score: 0 });
    });
  });
  if (!allBlocks.length) return "";

  const words = Array.from(new Set(queryWords));
  const documentFrequency = new Map();
  words.forEach((word) => {
    const count = allBlocks.filter((block) => block.lower.includes(word)).length;
    documentFrequency.set(word, count || 1);
  });
  allBlocks.forEach((block) => {
    let score = 0;
    words.forEach((word) => {
      if (block.lower.includes(word)) score += 10 * (1 + Math.log(allBlocks.length / documentFrequency.get(word)));
    });
    if (/\d/.test(block.text)) score += 2;
    block.score = score;
  });

  let best = allBlocks[0];
  allBlocks.forEach((block) => {
    if (block.score > best.score) best = block;
  });
  if (best.score <= 2) {
    return allBlocks.filter((block) => block.chunkIndex === 0).slice(0, 2).map((block) => block.text).join("\n");
  }

  const picked = [best];
  const sameChunk = allBlocks.filter((block) => block.chunkIndex === best.chunkIndex);
  const bestPosition = sameChunk.indexOf(best);
  let total = best.text.length;
  for (let index = bestPosition + 1; index < sameChunk.length; index += 1) {
    const candidate = sameChunk[index];
    if (total + candidate.text.length + 1 > maxChars) break;
    picked.push(candidate);
    total += candidate.text.length + 1;
  }
  for (let index = bestPosition - 1; index >= 0; index -= 1) {
    const candidate = sameChunk[index];
    if (total + candidate.text.length + 1 > maxChars) break;
    picked.push(candidate);
    total += candidate.text.length + 1;
  }
  const others = allBlocks
    .filter((block) => block.chunkIndex !== best.chunkIndex && block.score > 0)
    .sort((a, b) => b.score - a.score);
  for (const candidate of others) {
    if (candidate.score < best.score * 0.5) break;
    if (total + candidate.text.length + 2 <= maxChars) {
      picked.push(candidate);
      total += candidate.text.length + 2;
    }
    if (total >= maxChars - 100) break;
  }
  picked.sort((a, b) => (a.chunkIndex - b.chunkIndex) || (a.blockIndex - b.blockIndex));
  return picked.map((block) => block.text).join("\n\n");
}

const PROMPT_FILLER_WORDS = new Set([
  "drink", "drinks", "drinking", "eat", "eating", "use", "using", "make", "making",
  "safe", "safely", "need", "needs", "get", "getting", "much", "many", "long", "often",
  "should", "what", "when", "where", "why", "who", "which", "best", "good", "help",
  "first", "step", "steps", "emergency", "there", "have", "has", "had"
]);

function buildAgentMessages(userQuery, chunks) {
  const queryWords = String(userQuery || "")
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.filter((word) => word.length > 2 && !SEARCH_STOPWORDS.has(word) && !PROMPT_FILLER_WORDS.has(word)) || [];
  const body = buildFocusedExcerpt(chunks, queryWords, 540);
  const manualTitles = Array.from(new Set(chunks.map((chunk) => chunk.manual_title))).join("; ");

  const system = [
    "You copy exact text from a survival manual. Use only the excerpt. Do not add or change words, numbers, or units. Put any WARNING line first.",
    `If the excerpt does not answer the question, reply exactly: ${INSUFFICIENT_TEXT}`
  ].join(" ");

  const user = [
    `EXCERPT FROM "${manualTitles}":`,
    body,
    "",
    `QUESTION: ${userQuery}`,
    "Copy 2 to 3 exact lines from the excerpt that answer the question. Do not rewrite them. Put each line on its own line. Keep every number, amount, and unit. Start with the exact dose, amount, or time."
  ].join("\n");

  const messages = [
    { role: "system", content: system },
    { role: "user", content: user }
  ];
  messages.focusedExcerpt = body;
  messages.queryWords = queryWords;
  return messages;
}

const MEASURE_UNITS = "min|mins|minute|minutes|mg|ml|kg|km|cm|mm|ft|mi|lb|lbs|oz|hr|hrs|hour|hours|sec|secs|second|seconds|day|days|week|weeks|month|months|drop|drops|teaspoon|teaspoons|tablespoon|tablespoons|tsp|tbsp|cup|cups|liter|liters|litre|litres|gallon|gallons|quart|quarts|pint|pints|ounce|ounces|pound|pounds|gram|grams|kilogram|kilograms|milliliter|milliliters|milligram|milligrams|meter|meters|metre|metres|foot|feet|inch|inches|mile|miles|yard|yards|degree|degrees|m|l|g";
const NUMBER_WORD_MAP = {
  one: "1", two: "2", three: "3", four: "4", five: "5", six: "6",
  seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12"
};

function normalizeMeasureText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/\*\*|__|`/g, " ")
    .replace(/(\d),(\d{3})/g, "$1$2")
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g, (word) => NUMBER_WORD_MAP[word])
    .replace(/[°º]\s*([cf])\b/g, "°$1")
    .replace(/\bdegrees?\s+c(?:elsius)?\b/g, "°c")
    .replace(/\bdegrees?\s+f(?:ahrenheit)?\b/g, "°f")
    .replace(/\b(minutes?|mins?)\b/g, "min")
    .replace(/\b(hours?|hrs?)\b/g, "hr")
    .replace(/\b(seconds?|secs?)\b/g, "sec")
    .replace(/\b(feet|ft)\b/g, "foot")
    .replace(/\b(miles?|mi)\b/g, "mile")
    .replace(/\b(pounds?|lbs?)\b/g, "lb")
    .replace(/\b(ounces?|oz)\b/g, "oz")
    .replace(/\b(teaspoons?|tsp)\b/g, "teaspoon")
    .replace(/\b(tablespoons?|tbsp)\b/g, "tablespoon")
    .replace(/\b(liters?|litres?|l)\b/g, "l")
    .replace(/\b(milliliters?|millilitres?|ml)\b/g, "ml")
    .replace(/\b(meters?|metres?|m)\b/g, "m")
    .replace(/\b(millimeters?|millimetres?|mm)\b/g, "mm")
    .replace(/\b(centimeters?|centimetres?|cm)\b/g, "cm")
    .replace(/\b(kilometers?|kilometres?|km)\b/g, "km")
    .replace(/\b(kilograms?|kg)\b/g, "kg")
    .replace(/\b(milligrams?|mg)\b/g, "mg")
    .replace(/\b(grams?|g)\b/g, "g")
    .replace(/\b(gallons?)\b/g, "gallon")
    .replace(/\b(quarts?)\b/g, "quart")
    .replace(/\b(pints?)\b/g, "pint")
    .replace(/\b(cups?)\b/g, "cup")
    .replace(/\b(drops?)\b/g, "drop")
    .replace(/\b(days?)\b/g, "day")
    .replace(/\b(weeks?)\b/g, "week")
    .replace(/\b(months?)\b/g, "month")
    .replace(/\b(inch(?:es)?)\b/g, "inch")
    .replace(/\b(yards?)\b/g, "yard")
    .replace(/\b(degrees?)\b/g, "degree")
    .replace(/\bpercent\b/g, "%")
    .replace(/(\d)\s*%/g, "$1%")
    .replace(/\s+/g, " ")
    .trim();
}

function looksTruncatedAnswer(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed || trimmed.length < 12) return true;
  return !/[.!?\]\)\"”']\s*$/.test(trimmed);
}

function contentWords(text) {
  return (String(text || "").toLowerCase().match(/[a-z]{4,}/g) || [])
    .filter((word) => !SEARCH_STOPWORDS.has(word));
}

function stemWord(word) {
  return String(word || "").replace(/(ing|ed|es|s)$/, "");
}

function trimToCompleteEnding(text) {
  const trimmed = String(text || "").trim();
  if (!looksTruncatedAnswer(trimmed)) return trimmed;
  const lines = trimmed.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  while (lines.length && looksTruncatedAnswer(lines[lines.length - 1])) lines.pop();
  let cut = lines.join("\n").trim();
  if (!cut) {
    const endings = Array.from(trimmed.matchAll(/[.!?](?=\s|$)/g));
    if (endings.length) {
      const last = endings[endings.length - 1];
      cut = trimmed.slice(0, last.index + 1).trim();
    }
  }
  if (cut.length < 20) return "";
  if (cut.startsWith('"') && !cut.endsWith('"')) cut = cut.slice(1).trim();
  return cut;
}

function isGroundedInExcerpts(answer, excerpts, queryWords) {
  const queryStems = new Set((queryWords || []).map(stemWord));
  const answerWords = new Set(contentWords(answer).map(stemWord).filter((word) => !queryStems.has(word)));
  if (!answerWords.size) return false;
  const excerptWords = new Set(contentWords(excerpts).map(stemWord));
  let shared = 0;
  answerWords.forEach((word) => {
    if (excerptWords.has(word)) shared += 1;
  });
  return shared / answerWords.size >= 0.4;
}

function findUnsupportedMeasurement(answer, excerpts) {
  const cleaned = String(answer || "").replace(/^\s*\d+[.)]\s+/gm, " ");
  const answerNorm = normalizeMeasureText(cleaned);
  const excerptNorm = normalizeMeasureText(excerpts);
  const pattern = new RegExp(`\\b(\\d+\\/\\d+|\\d+(?:\\.\\d+)?)\\s*(%|°[cf]|(?:${MEASURE_UNITS})\\b)`, "g");
  let match;
  while ((match = pattern.exec(answerNorm))) {
    const number = match[1];
    const unit = match[2];
    let present = false;
    if (unit === "%" || unit.startsWith("°")) {
      present = excerptNorm.includes(`${number}${unit}`) || excerptNorm.includes(`${number} ${unit}`);
    } else {
      present = new RegExp(`\\b${escapeRegExp(number)}\\s+${escapeRegExp(unit)}\\b`).test(excerptNorm);
    }
    if (!present) return match[0].trim();
  }
  return "";
}

async function runSurvivalAgent(userQuery, onToken) {
  const chunks = retrieveAgentChunks(userQuery);
  if (!chunks.length) {
    return { text: INSUFFICIENT_TEXT, chunks: [], skippedModel: true };
  }
  const messages = buildAgentMessages(userQuery, chunks);
  const focusedExcerpt = messages.focusedExcerpt || "";
  const queryWords = messages.queryWords || [];
  const text = await generateWithWorker(messages, onToken);
  return { text: String(text || "").trim(), chunks, focusedExcerpt, queryWords };
}

async function askQuestion(rawQuestion) {
  const question = String(rawQuestion || "").trim();
  if (!question || state.generating || state.busy || state.loadingModel) return;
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

async function prepareAndRunQuestion(question) {
  if (!state.modelCached && !state.workerReady) {
    appendFallbackAnswer(`The AI model (about ${MODEL.approxSizeMB} MB) is not downloaded yet. Tap “Download AI model” once while online for AI answers. Closest manual pages:`, question);
    return;
  }

  const assistant = appendAssistantMessage(state.workerReady ? THINKING_TEXT : "Loading the saved AI model…");
  if (!state.workerReady) {
    let failed = null;
    try {
      await loadModel();
    } catch (error) {
      failed = error;
    }
    if (failed) {
      assistant.root.remove();
      if (isAbortError(failed) || state.searchOnly) return;
      const problem = friendlyModelError(failed);
      showBanner(`The AI model could not load: ${problem}. Search still works offline.`, "error");
      appendFallbackAnswer(`The AI model could not load: ${problem}. Closest manual pages:`, question);
      return;
    }
  }

  if (state.searchOnly) {
    assistant.body.textContent = "Stopped. Search only is on.";
    scrollChat();
    updateModelControls();
    updateChatModeUI();
    return;
  }

  await runLoadedAssistant(question, assistant);
}

async function runLoadedAssistant(question, assistant) {
  state.generating = true;
  assistant.root.classList.add("streaming");
  assistant.body.textContent = THINKING_TEXT;
  updateModelControls();
  updateChatModeUI();

  try {
    const result = await runSurvivalAgent(question, (delta, fullText) => {
      assistant.body.textContent = fullText;
      scrollChat();
    });
    let finalText = result && result.text ? result.text : INSUFFICIENT_TEXT;
    let replaced = false;
    if (/INSUFFICIENT DATA/i.test(finalText) || /\bdo not guess\b/i.test(finalText)) finalText = INSUFFICIENT_TEXT;

    if (finalText !== INSUFFICIENT_TEXT && result.chunks && result.chunks.length) {
      const excerptText = result.chunks
        .map((chunk) => `${chunk.manual_title}\n${chunk.section}\n${chunk.text}`)
        .join("\n\n");
      if (hasRunawayRepetition(finalText)) {
        replaced = true;
        finalText = "The AI started repeating itself, so this answer was replaced with exact manual pages. Read the manual pages and Sources Consulted below.";
      } else {
        if (looksTruncatedAnswer(finalText)) {
          const completeText = trimToCompleteEnding(finalText);
          if (completeText) {
            finalText = completeText;
          } else {
            replaced = true;
            finalText = "The AI answer stopped early, so it was replaced with exact manual pages. Read the manual pages and Sources Consulted below.";
          }
        }
        if (!replaced) {
          const unsupported = findUnsupportedMeasurement(finalText, excerptText);
          if (unsupported) {
            replaced = true;
            finalText = `The AI used a number or unit that is not in the manuals (${unsupported}), so this answer was replaced with exact manual pages. Read the excerpts and Sources Consulted below.`;
          } else if (!isGroundedInExcerpts(finalText, result.focusedExcerpt || excerptText, result.queryWords || [])) {
            replaced = true;
            finalText = "The AI could not copy a clear answer from the manuals, so this answer was replaced with exact manual pages. Read the manual pages and Sources Consulted below.";
          }
        }
      }
    }

    assistant.root.classList.remove("streaming");
    assistant.body.textContent = finalText;
    if (result.chunks && result.chunks.length) {
      renderSources(assistant.root, result.chunks);
      renderAnswerExcerpts(assistant.root, result.chunks, replaced);
    }
  } catch (error) {
    assistant.root.classList.remove("streaming");
    if (state.searchOnly) {
      const current = assistant.body.textContent ? assistant.body.textContent.trim() : "";
      const partial = current === THINKING_TEXT ? "" : current;
      assistant.body.textContent = `${partial ? `${partial}\n\n` : ""}Stopped. Search only is on.`;
    } else if (isAbortError(error)) {
      const current = assistant.body.textContent ? assistant.body.textContent.trim() : "";
      const partial = current === THINKING_TEXT ? "" : current;
      assistant.body.textContent = `${partial ? `${partial}\n\n` : ""}Stopped.`;
    } else {
      assistant.root.remove();
      terminateWorker();
      const problem = friendlyModelError(error);
      showBanner(`The AI could not finish: ${problem}. Search still works.`, "error");
      appendFallbackAnswer(`The AI could not finish: ${problem}. Closest manual pages:`, question);
    }
  } finally {
    state.generating = false;
    assistant.root.classList.remove("streaming");
    setModelBadgeFromState();
    updateModelInfo();
    updateModelControls();
    updateChatModeUI();
    scrollChat();
  }
}

async function answerQuestion(question) {
  appendUserMessage(question);
  els.chatInput.value = "";

  if (!state.index) {
    appendFallbackAnswer("The manuals are not loaded yet. Reload the page and try again.", question);
    return;
  }
  if (state.searchOnly) {
    appendFallbackAnswer("Search only is on. AI is off. Closest manual pages:", question);
    return;
  }
  await prepareAndRunQuestion(question);
}

function handleChatSubmit(event) {
  event.preventDefault();
  if (state.generating) {
    stopGeneration();
    return;
  }
  if (state.busy || state.loadingModel) return;
  const question = els.chatInput.value.trim();
  if (!question) {
    els.chatInput.focus();
    return;
  }
  askQuestion(question);
}

/* ---------- Events and boot ---------- */

function loadPreferences() {
  state.searchOnly = safeGetStorage(STORAGE_KEYS.searchOnly) === "1";
  try {
    OLD_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
  } catch (error) {
    // Cleaning old preferences is best-effort.
  }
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

  els.categorySelect.addEventListener("change", () => {
    state.activeCategory = els.categorySelect.value;
    runSearch();
  });

  els.searchResults.addEventListener("click", (event) => {
    const card = event.target.closest("[data-manual-id]");
    if (card) openManual(card.dataset.manualId);
  });

  els.searchOnlyToggle.addEventListener("change", () => {
    applySearchOnly(els.searchOnlyToggle.checked);
  });

  els.cacheModelBtn.addEventListener("click", handleCacheClick);
  els.chatForm.addEventListener("submit", handleChatSubmit);

  els.chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (state.generating) {
        stopGeneration();
        return;
      }
      if (state.busy || state.loadingModel) return;
      if (typeof els.chatForm.requestSubmit === "function") {
        els.chatForm.requestSubmit();
      } else {
        els.chatForm.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      }
    }
  });

  els.quickPrompts.addEventListener("click", (event) => {
    const button = event.target.closest(".quick-btn");
    if (!button || button.disabled || state.generating || state.busy || state.loadingModel) return;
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
    announce("Back online.");
  });
  window.addEventListener("offline", () => {
    announce("You are offline. Cached app files and manuals remain available.");
  });
}

function init() {
  cacheElements();
  loadPreferences();
  bindEvents();

  applySearchOnly(state.searchOnly, { persist: false });
  setModelBadgeFromState();
  updateModelInfo();
  updateModelControls();
  updateChatModeUI();

  setupServiceWorker();
  loadIndex();
  detectModelCache().then((cached) => {
    state.modelCached = cached;
    setModelBadgeFromState();
    updateModelInfo();
    updateModelControls();
    updateChatModeUI();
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
