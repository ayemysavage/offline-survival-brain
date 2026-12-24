/* Offline Survival Brain — standalone offline PWA logic
 * Zero backend, zero AI. Search and the manual reader work with no network.
 */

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
  ["heat", "hot", "heatstroke", "sunstroke", "overheating", "sunburn", "cooling", "cool"],
  ["smoke", "carbon", "monoxide", "fumes", "fume", "co", "ventilation", "ventilate", "generator", "generators", "detector"],
  ["sick", "sickness", "ill", "illness", "vomit", "vomiting", "diarrhea", "fever", "infect", "infected", "infection", "infections", "disease", "poison", "poisoning", "poisoned", "nausea", "sepsis", "septicemia"],
  ["hurt", "injured", "injury", "injuries", "pain", "fracture", "broken", "sprain"],
  ["breathe", "breathing", "breath", "airway", "choking", "cpr", "rescue", "respiration"],
  ["snake", "snakebite", "snakes", "bite", "bites", "bitten", "spider", "scorpion", "rabies", "animal", "animals"],
  ["power", "electricity", "electric", "solar", "battery", "batteries", "charger", "charge", "charging", "grid", "blackout"],
  ["toilet", "latrine", "pee", "poop", "urine", "feces", "sanitation", "hygiene", "soap", "wash", "washing", "handwashing", "disposal", "sewage", "sewer", "blackwater"],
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
  ["thrive", "thriving", "collapse", "collapsed", "society", "societies", "survive", "survival", "prepared", "preparedness", "prepping", "prepper", "roadmap", "self-sufficient", "homestead", "homesteading", "resilience", "resilient", "sustainable", "sustainability", "priority", "priorities", "checklist", "checklists", "beginner", "beginners", "foundations"],
  // Expansion terms: disaster, transport, animals, family, governance, materials, water, food, plants.
  ["earthquake", "earthquakes", "tsunami", "tsunamis", "landslide", "landslides", "mudslide", "tremor", "tremors", "seismic", "aftershock", "aftershocks", "drop", "cover", "hold", "slope"],
  ["hurricane", "hurricanes", "typhoon", "typhoons", "cyclone", "cyclones", "tornado", "tornadoes", "windstorm", "windstorms", "gale", "storm", "storms", "evacuate", "evacuation", "basement", "wind"],
  ["chemical", "chemicals", "spill", "leak", "hazmat", "hazardous", "radiation", "radioactive", "nuclear", "fallout", "shelter", "seal", "ventilation", "decontamination", "evacuation"],
  ["firefighting", "firefighter", "firefighters", "brigade", "wildfire", "brush", "hose", "extinguisher", "bucket", "firebreak", "fireline", "hydrant"],
  ["rescue", "sar", "missing", "search", "rubble", "collapse", "collapsed", "trapped", "grid", "marking", "extraction", "litter", "carry"],
  ["pandemic", "epidemic", "outbreak", "quarantine", "isolation", "isolate", "mask", "masks", "ventilation", "contact", "tracing", "sick", "beds", "mass"],
  ["bicycle", "bicycles", "bike", "bikes", "cart", "carts", "wheelbarrow", "wheel", "wheels", "tire", "tyre", "tires", "tyres", "tube", "puncture", "spoke", "spokes", "chain", "brake", "brakes", "axle", "bearing", "bearings"],
  ["pack", "mule", "mules", "donkey", "donkeys", "horse", "horses", "saddle", "saddlebag", "harness", "pannier", "sledge", "sled", "sledges"],
  ["boat", "boats", "raft", "rafts", "ferry", "ferries", "canoe", "dugout", "coracle", "buoyancy", "paddle", "pole", "outboard", "lifejacket", "crossing"],
  ["road", "roads", "bridge", "bridges", "culvert", "culverts", "ford", "fords", "track", "tracks", "gravel", "drainage", "rut", "ruts", "pothole", "potholes", "washout"],
  ["cellar", "cellars", "icebox", "icehouse", "evaporative", "cooler", "coolers", "zeer", "refrigerator", "refrigeration", "ferment", "temperature", "thermometer"],
  ["courier", "couriers", "post", "mail", "letter", "letters", "package", "packages", "waybill", "route", "routes", "handoff", "message", "messages", "runner", "runners"],
  ["fuel", "fuels", "diesel", "petrol", "gasoline", "kerosene", "lubricant", "lubricants", "oil", "oils", "grease", "biodiesel", "woodgas", "siphon", "jerrycan", "jerrycans"],
  ["livestock", "veterinary", "vet", "cattle", "cow", "cows", "goat", "goats", "sheep", "pig", "pigs", "poultry", "chicken", "chickens", "rabbit", "rabbits", "disease", "diseases", "vaccine", "vaccines", "zoonosis", "zoonoses"],
  ["veterinary", "vet", "kit", "medicine", "medicines", "dose", "doses", "wound", "wounds", "isolation", "isolate", "manure", "cull", "culling"],
  ["feed", "feeds", "fodder", "silage", "hay", "straw", "forage", "grain", "grains", "ration", "rations", "mineral", "minerals", "mold", "mould", "mycotoxin"],
  ["breeding", "breed", "breeds", "mating", "gestation", "pregnancy", "birth", "births", "kidding", "lambing", "farrowing", "calving", "colostrum", "young", "stock", "weaning"],
  ["draft", "working", "ox", "oxen", "plow", "plough", "wagon", "training", "hoof", "hooves", "welfare"],
  ["fish", "fishes", "pond", "ponds", "aquaculture", "tilapia", "carp", "catfish", "stocking", "fingerlings", "oxygen", "aeration", "harvest", "fishing"],
  ["dog", "dogs", "puppy", "puppies", "guardian", "guard", "sheepdog", "training", "rabies", "companion"],
  ["child", "children", "kid", "kids", "infant", "infants", "baby", "babies", "fever", "diarrhea", "diarrhoea", "vomiting", "cough", "pneumonia", "malaria", "malnutrition", "oral", "rehydration", "ors", "zinc", "immunization", "vaccination", "growth"],
  ["contraception", "contraceptive", "family", "planning", "birth", "control", "condom", "condoms", "pill", "pills", "implant", "iud", "sti", "stis", "std", "stds", "sexually", "transmitted", "reproductive", "menstrual", "period", "periods", "pregnancy"],
  ["miscarriage", "miscarriages", "pregnancy", "loss", "stillbirth", "bleeding", "cramping", "grief", "grieving", "memorial", "burial", "support"],
  ["mental", "health", "depression", "depressed", "anxiety", "panic", "trauma", "ptsd", "suicide", "suicidal", "self", "harm", "counseling", "counselling", "sleep", "stress", "coping", "safety", "plan"],
  ["addiction", "addicted", "alcohol", "drinking", "withdrawal", "detox", "drug", "drugs", "substance", "opioid", "opioids", "smoking", "tobacco", "relapse", "recovery"],
  ["palliative", "hospice", "end", "life", "dying", "death", "comfort", "pain", "relief", "family", "terminal", "mouth"],
  ["land", "property", "inheritance", "deed", "deeds", "title", "titles", "ownership", "boundary", "boundaries", "survey", "map", "record", "records", "will", "wills", "widow", "widows", "tenure"],
  ["treasury", "fund", "funds", "budget", "fees", "tax", "taxes", "receipt", "receipts", "ledger", "audit", "audits", "fraud", "public", "money", "community", "accounting", "signers"],
  ["cooperative", "cooperatives", "coop", "coops", "co-op", "shared", "tools", "machines", "equipment", "member", "members", "membership", "maintenance", "rules", "share"],
  ["money", "cash", "savings", "bank", "banks", "banking", "claim", "claims", "currency", "inflation", "credit", "debt", "insurance", "barter", "scrip"],
  ["vital", "records", "birth", "births", "death", "deaths", "marriage", "register", "registry", "certificate", "certificates", "public", "health", "vaccination", "vaccinations", "privacy", "reporting"],
  ["outside", "agencies", "agency", "aid", "donor", "donors", "ngo", "ngos", "government", "independence", "agreement", "agreements", "distribution", "transparency", "dependency"],
  ["glass", "glassmaking", "windows", "window", "pane", "panes", "glazing", "bottle", "bottles", "annealing", "kiln", "silica", "sand"],
  ["glue", "glues", "adhesive", "adhesives", "hide", "bone", "casein", "resin", "paste", "clamp", "clamps", "bond", "bonding"],
  ["paint", "paints", "pigment", "pigments", "varnish", "varnishes", "limewash", "linseed", "tar", "pitch", "wood", "finish", "finishes", "lead", "colors", "colours"],
  ["paper", "papermaking", "rag", "rags", "fiber", "fibres", "fibers", "screen", "sizing", "press", "ink", "inks", "charcoal", "slate", "chalk", "writing"],
  ["printing", "print", "woodblock", "type", "typeset", "bookbinding", "book", "books", "binding", "bind", "copy", "copying", "carbon", "stencil", "archive", "archives"],
  ["media", "literacy", "civics", "rumor", "rumour", "rumors", "rumours", "misinformation", "disinformation", "propaganda", "fake", "news", "verify", "verification", "source", "sources", "notice", "bulletin"],
  ["milling", "mill", "mills", "grind", "grinding", "flour", "bread", "baking", "bake", "flatbread", "sourdough", "dough", "oven", "cooking", "staples"],
  ["dairy", "milk", "cheese", "yogurt", "yoghurt", "butter", "pasteurize", "pasteurization", "meat", "smoking", "smoke", "salting", "curing", "drying", "canning", "preserve", "preserving", "spoilage"],
  ["plant", "plants", "pest", "pests", "aphid", "aphids", "blight", "mildew", "wilt", "rot", "insect", "insects", "bug", "bugs", "neem", "soap", "spray", "scouting", "resistant"],
  ["rotation", "cover", "crops", "green", "weed", "weeds", "weeding", "mulch", "mulching", "seeds", "seedbed", "allelopathy", "legume", "legumes", "nitrogen"],
  ["greenhouse", "greenhouses", "frame", "frames", "hoop", "polytunnel", "frost", "season", "extension", "ventilation", "shade", "hardening", "seedlings"],
  ["community", "village", "water", "system", "systems", "committee", "shared", "well", "spring", "tank", "tanks", "distribution", "chlorination", "pump", "pumps", "spare", "parts", "fair"],
  ["dam", "dams", "pond", "ponds", "reservoir", "reservoirs", "check", "spillway", "catchment", "earth", "seepage", "sediment", "livestock", "fish", "safety", "downstream"],
  ["desalination", "desalinate", "seawater", "saltwater", "salt", "solar", "still", "stills", "distillation", "distill", "reverse", "osmosis", "membrane", "brine", "coastal", "coast"],
  // New reference, safety-gap, family, animal, food, tool, record, and culture topics.
  ["lookalike", "lookalikes", "hemlock", "foxglove", "nightshade", "hogweed", "pokeweed", "castor", "yew", "rhubarb", "deathcap", "death", "cap", "morel", "morels", "destroying", "angel", "amanita", "coral", "copperhead", "widow", "recluse", "scorpion", "ammonia", "antifreeze", "windshield", "rat", "poison", "bait", "lye", "kerosene", "mushroom", "mushrooms", "confused"],
  ["menstrual", "menstruation", "period", "periods", "pads", "pad", "tampon", "tampons", "cloth", "diaper", "diapers", "nappy", "nappies", "flies", "fly", "flooded", "carcass", "carcasses", "dead", "animal", "privacy", "dignity", "toilet", "latrine", "latrines"],
  ["desert", "snow", "ice", "frozen", "melt", "melting", "dew", "condensation", "transpiration", "muddy", "turbid", "floodwater", "altitude", "mountain", "oasis", "seep", "dry", "still", "desert"],
  ["label", "labels", "medicine", "medicines", "medication", "syrup", "tablet", "tablets", "pill", "pills", "expiry", "expired", "leftover", "rehydration", "ors", "dehydration", "allergy", "allergic", "infection", "pain", "strength", "active", "ingredient", "ingredients"],
  ["dementia", "alzheimer", "memory", "wandering", "confused", "confusion", "caregiver", "swallow", "swallowing", "communication", "board", "boards", "picture", "pictures", "deaf", "hearing", "speech", "nonverbal", "tracheostomy", "stroke"],
  ["trauma", "grief", "grieving", "scared", "nightmare", "nightmares", "bedwetting", "teen", "teenager", "teenagers", "routine", "ages", "age", "children", "child", "play"],
  ["chicken", "chickens", "hen", "hens", "rooster", "poultry", "duck", "ducks", "goose", "geese", "chick", "chicks", "egg", "eggs", "brooder", "brooding", "mites", "coccidiosis", "pecking", "feathers", "coop", "coops", "lice"],
  ["slaughter", "slaughtering", "butcher", "butchering", "eviscerate", "carcass", "meat", "hide", "pelt", "shearing", "shear", "sheep", "wool", "fleece", "skirt", "carding", "spin", "spinning", "chill", "chilling", "gut", "guts", "offal", "stunning", "stun"],
  ["oil", "oils", "press", "pressing", "sunflower", "sesame", "peanut", "groundnut", "coconut", "olive", "sweetener", "sweeteners", "honey", "syrup", "molasses", "sugar", "beet", "cane", "maple", "trapping", "traps", "snare", "snares", "snaring", "insect", "insects", "cricket", "crickets", "grasshopper", "grasshoppers", "mealworm", "mealworms", "termite", "termites", "locust", "locusts", "entomophagy", "aflatoxin"],
  ["needle", "needles", "awl", "awls", "bodkin", "fishhook", "fishhooks", "hook", "hooks", "wire", "bone", "antler", "scale", "scales", "balance", "weigh", "rain", "gauge", "raingauge", "sundial", "sun", "clock", "shadow", "field"],
  ["form", "forms", "template", "templates", "agreement", "agreements", "minutes", "court", "mediation", "record", "records", "election", "vote", "voting", "census", "household", "list", "will", "wills", "inheritance", "contract", "contracts", "signature", "witness", "witnesses", "shared"],
  ["faith", "religion", "religious", "prayer", "ritual", "worship", "church", "mosque", "temple", "festival", "festivals", "holiday", "holidays", "celebration", "sports", "game", "games", "sport", "club", "clubs", "guild", "dance", "feast"],
  ["hazard", "hazards", "regional", "sheet", "sheets", "volcano", "volcanic", "landslide", "earthquake", "wildfire", "flood", "hurricane", "typhoon", "tornado", "cold", "heat", "prepared"],
  ["glossary", "dictionary", "definition", "definitions", "terms", "meanings", "jargon", "abbreviation", "abbreviations", "coverage", "gaps", "gap", "overview", "contents", "index", "pocket", "card", "cards", "reference", "minutes"]

];

// Shared query patterns feed both synonym expansion (QUERY_PHRASE_GROUPS) and
// curated guide pins (QUERY_GUIDE_RULES), so the two lists stay in step.
const QUERY_PATTERNS = {
  allergic: /\b(anaphylaxis|anaphylactic|anaphylactic shock|allergic reaction|severe allergy|severe allergic reaction|throat closing|throat tight|throat swelling|swollen throat|swelling of (the )?(lips|tongue|throat)|lip or tongue swelling|hives)\b/,
  cardiacArrest: /\b(cardiac arrest|cardiac(?! (symptoms?|pain|problem))|heart (has )?stopped( beating)?|no pulse|pulseless|not breathing|stopped breathing|not breathing normally)\b/,
  poisoning: /\b(overdose|overdosed|drug overdose|medicine overdose|alcohol overdose|took too (much|many)|too many (pills|tablets|capsules|medicines|drugs)|swallowed (pills|tablets|medicine|medicines|drugs|poison|poisons|bleach|chemicals?|antifreeze)|poisoning|poisoned)\b/,
  heatIllness: /\b(heat stroke|heatstroke|sunstroke|sun stroke|heat exhaustion|heat illness|overheated|overheating)\b/,
  heart: /\b(heart attack|heart problem|heart pain|chest pain|chest tightness|chest pressure|crushing chest|cardiac symptoms?|cardiac pain|cardiac problem)\b/,
  sepsis: /\b(sepsis|septic shock|septicemia|blood poisoning)\b/,
  dehydration: /\b(dehydrated|dehydration|rehydrate|rehydration|oral rehydration|fluid loss)\b/,
  waterTreatment: /\b(dirty|unsafe|contaminated|polluted|cloudy|muddy|murky|smelly)\s+water\b|\bwater\b.{0,20}\b(dirty|unsafe|contaminated|polluted|not safe|looks bad|smells bad|smells odd)\b|\b(bleach|chlorine|iodine|boil|boiling|purify|purifying|purification|disinfect|disinfecting|disinfection|filter|filtering|treat|treating|clean|cleaning|sterilize|make|making|safe)\b.{0,25}\bwater\b|\bwater\b.{0,20}\b(disinfection|disinfect|treatment|purify|purification|filter|boil|bleach|chlorine|safe to drink)\b/,
  waterStorage: /\b(store|storing|storage|save|saving|keep|keeping|supply|supplies|reserve|reserves)\b.{0,20}\bwater\b|\bwater\b.{0,15}\b(storage|supply|supplies|reserves?|containers?|barrels?|tanks?)\b/,
  childIllness: /\b(?=.*\b(baby|babies|infant|infants|newborn|newborns|child|children|kid|kids|toddler|toddlers)\b)(?=.*\b(fever|sick|ill|illness|diarrhea|diarrhoea|vomiting|cough|not eating|not drinking|malnutrition)\b)/,
  childBreathing: /\b(?=.*\b(baby|babies|infant|infants|newborn|newborns|child|children|kid|kids)\b)(?=.*\b(not breathing|stopped breathing|choking|choke|lifeless|blue lips|turning blue)\b)/,
  sharpWound: /\b(knife|stab|stabbed|gunshot|machete|penetrating|deep)\s*(wound|wounds|injury|cut)\b|\b(stabbed|cut|shot)\b.{0,15}\b(knife|gun|machete)\b/,
  cutBodyPart: /\b(cut|cuts|cutting|sliced|slashed|gashed)\b.{0,25}\b(hand|hands|finger|fingers|thumb|arm|arms|leg|legs|foot|feet|toe|toes|head|face|scalp|lip|ear|nose)\b|\b(hand|hands|finger|fingers|arm|arms|leg|legs|foot|feet|head|face)\b.{0,15}\b(cut|cuts|sliced|slashed|gash)\b/,
  animal: /\b(dog|dogs|cat|cats|chicken|chickens|poultry|hen|hens|rooster|roosters|livestock|cattle|cow|cows|goat|goats|sheep|pig|pigs|horse|horses|donkey|donkeys|mule|mules|animal|animals|bee|bees|rabbit|rabbits)\b/,
  dogIllness: /\b(?=.*\b(dog|dogs|puppy|puppies|canine)\b)(?=.*\b(heat stroke|heatstroke|heat stress|heat exhaustion|dehydration|dehydrated|overheating|allergic reaction|anaphylaxis|poisoning|poisoned|vomiting|diarrhea|sick|illness|injury|wound|wounds|shock|not eating|collapse|collapsed)\b)/,
  birdIllness: /\b(?=.*\b(chicken|chickens|hen|hens|rooster|roosters|poultry|chick|chicks|duck|ducks|goose|geese|bird|birds)\b)(?=.*\b(heat stroke|heatstroke|heat stress|heat exhaustion|dehydration|dehydrated|overheating|allergic reaction|anaphylaxis|poisoning|poisoned|vomiting|diarrhea|sick|illness|injury|wound|wounds|shock|not eating|collapse|collapsed)\b)/,
  livestockIllness: /\b(?=.*\b(livestock|cattle|cow|cows|goat|goats|sheep|pig|pigs|horse|horses|donkey|donkeys|mule|mules|animal|animals|rabbit|rabbits)\b)(?=.*\b(heat stroke|heatstroke|heat stress|heat exhaustion|dehydration|dehydrated|overheating|allergic reaction|anaphylaxis|poisoning|poisoned|vomiting|diarrhea|sick|illness|injury|wound|wounds|shock|not eating|collapse|collapsed)\b)/
};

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
  { pattern: QUERY_PATTERNS.allergic, terms: ["anaphylaxis", "allergic", "epinephrine", "hives", "swelling", "breathing", "airway", "wounds"] },
  { pattern: /\b(electric shock|electrocuted|electrocution|electrical shock)\b/, terms: ["burns", "burn", "electrical", "electrocution", "shock", "unconscious", "breathing", "cpr"] },
  { pattern: /\b(electric|electrical|electrocution)\b.{0,15}\b(burn|burns|shock|injury)\b/, terms: ["burns", "burn", "electrical", "electrocution", "shock", "unconscious", "breathing", "cpr"] },
  { pattern: /\b(stroke|face droop|arm weakness|trouble speaking|slurred speech)\b/, terms: ["stroke", "droop", "weakness", "speaking", "sudden", "face", "arm", "brain"] },
  { pattern: QUERY_PATTERNS.childBreathing, terms: ["cpr", "choking", "infant", "baby", "breathing", "airway", "rescue"] },
  { pattern: /\b(latrine|latrines|outhouse|pit toilet|toilet|toilets|human waste|feces|poop|sewage|sewer|sewers|blackwater|handwashing)\b/, terms: ["sanitation", "latrine", "toilet", "waste", "hygiene", "soap", "disposal", "sewage", "composting"] },
  { pattern: /\b(generator fumes|fumes from (a |the )?generator|carbon monoxide|charcoal indoors|generator indoors|generator inside|generator in the house)\b/, terms: ["carbon", "monoxide", "co", "detector", "ventilation", "generator", "fumes", "poisoning"] },
  { pattern: /\b(build|make|start|light|kindle)\b.{0,20}\b(fire|campfire|stove)\b/, terms: ["fire", "campfire", "tinder", "kindling", "ignite", "flame", "firewood", "safety", "making", "stove"] },
  { pattern: /\b(build|building|construct|make)\b.{0,20}\b(house|home|cabin|hut|shelter|dwelling)\b/, terms: ["natural", "earthbag", "earth", "stone", "masonry", "cob", "adobe", "timber", "bamboo", "roof", "foundation", "drainage", "building", "home", "house", "shelter"] },
  { pattern: /\b(fix|repair|patch|leaky|leaking|leak|replace)\b.{0,20}\b(roof|roofs|shingle|shingles|flashing|gutter|gutters)\b|\b(roof|roofs)\b.{0,20}\b(leak|leaks|leaky|leaking|repair|fix|patch)\b/, terms: ["roof", "leaks", "leak", "leaky", "mold", "mould", "flashing", "shingles", "gutter", "gutters", "ceiling", "attic", "window"] },
  { pattern: /\b(store|storing|storage|keep|keeping|preserve)\b.{0,25}\b(food|meat|grain|vegetables|harvest|leftovers)\b/, terms: ["storage", "preserve", "preservation", "canning", "fridge", "spoil", "drying", "dry", "food"] },
  { pattern: /\b(earthquake|earthquakes|tremor|tremors|tsunami|tsunamis|landslide|landslides|mudslide|mudslides)\b/, terms: ["earthquake", "tsunami", "landslide", "drop", "cover", "hold", "evacuation", "slope"] },
  { pattern: /\b(hurricane|typhoon|cyclone|tornado|tornadoes|windstorm|high winds|severe storm)\b/, terms: ["hurricane", "typhoon", "tornado", "windstorm", "storm", "shelter", "evacuation"] },
  { pattern: /\b(chemical spill|chemical leak|chemical cloud|radiation|radioactive|nuclear|fallout|hazmat|hazardous material|hazardous materials|gas leak|chlorine gas)\b/, terms: ["chemical", "radiation", "hazmat", "spill", "shelter", "ventilation", "evacuation"] },
  { pattern: /\b(house fire|building fire|fire spreads|stop a fire|fire brigade|community firefighting|firefighting|wildfire coming)\b/, terms: ["firefighting", "brigade", "wildfire", "hose", "extinguisher", "firebreak", "community"] },
  { pattern: /\b(search and rescue|rescue team|missing person|missing child|collapsed building|building collapse|trapped in rubble|rubble rescue)\b/, terms: ["rescue", "search", "rubble", "collapse", "grid", "marking", "team"] },
  { pattern: /\b(pandemic|epidemic|outbreak response|community quarantine|isolate sick|mass quarantine)\b/, terms: ["pandemic", "epidemic", "outbreak", "quarantine", "isolation", "mask", "ventilation"] },
  { pattern: /\b(root cellar|cold storage|ice house|keep food cold|evaporative cooler|zeer pot|refrigerator without power|food without fridge)\b/, terms: ["root", "cellar", "cold", "storage", "ice", "evaporative", "cooler", "temperature"] },
  { pattern: /\b(flat tire|fix a bike|repair a bike|bicycle repair|cart repair|wheelbarrow|wheel bearing|broken spoke)\b/, terms: ["bicycle", "bike", "cart", "tire", "tube", "spoke", "brake", "axle", "bearing", "repair"] },
  { pattern: /\b(build a raft|make a raft|raft|boat|ferry|canoe|dugout boat)\b/, terms: ["boat", "raft", "ferry", "canoe", "buoyancy", "paddle", "pole", "crossing"] },
  { pattern: /\b(load a pack animal|pack animal|pack mule|donkey|harness|sledge|sled)\b/, terms: ["pack", "animal", "mule", "donkey", "harness", "saddle", "load", "sledge"] },
  { pattern: /\b(fix a road|repair road|small bridge|bridge repair|ford|culvert|washed out road)\b/, terms: ["road", "bridge", "culvert", "ford", "drainage", "washout", "track"] },
  { pattern: /\b(store fuel|fuel storage|diesel|petrol|gasoline|kerosene|lubricating oil|biodiesel)\b/, terms: ["fuel", "diesel", "petrol", "gasoline", "kerosene", "lubricant", "oil", "storage", "safety"] },
  { pattern: /\b(sick animal|animal sick|livestock health|vet kit|animal disease|animal medicine|livestock disease)\b/, terms: ["livestock", "health", "veterinary", "vet", "kit", "disease", "isolation", "signs"] },
  { pattern: /\b(animal feed|livestock feed|fodder|silage|hay for animals|feed animals)\b/, terms: ["feed", "fodder", "silage", "hay", "forage", "ration", "animals"] },
  { pattern: /\b(breeding animals|animal birth|goat kidding|lambing|calving|farrowing|young stock|colostrum)\b/, terms: ["breeding", "birth", "kidding", "lambing", "calving", "colostrum", "young", "stock"] },
  { pattern: /\b(draft animal|working animal|draft horse|ox team|plow with oxen|working ox)\b/, terms: ["draft", "working", "ox", "oxen", "horse", "harness", "plow", "training"] },
  { pattern: /\b(fish pond|fish ponds|aquaculture|raise fish|fish farming|tilapia pond)\b/, terms: ["fish", "pond", "aquaculture", "tilapia", "stocking", "oxygen", "harvest"] },
  { pattern: /\b(working dog|guard dog|livestock guardian|guardian dog|sheepdog)\b/, terms: ["dog", "dogs", "working", "guardian", "livestock", "training", "rabies"] },
  { pattern: QUERY_PATTERNS.childIllness, terms: ["child", "children", "fever", "diarrhea", "vomiting", "cough", "oral", "rehydration", "illness", "danger"] },
  { pattern: /\b(contraception|birth control|family planning|condom|condoms|sti|stis|std|sexually transmitted|reproductive health|menstrual|period supplies)\b/, terms: ["reproductive", "health", "contraception", "family", "planning", "sti", "condom", "menstrual", "period"] },
  { pattern: /\b(miscarriage|pregnancy loss|lost the baby|stillbirth|bleeding in pregnancy)\b/, terms: ["miscarriage", "pregnancy", "loss", "bleeding", "grief", "support", "warning"] },
  { pattern: /\b(depressed|depression|anxiety|panic attack|ptsd|trauma|suicide|suicidal|kill myself|self harm|mental health)\b/, terms: ["mental", "health", "depression", "trauma", "suicide", "safety", "support", "grief"] },
  { pattern: /\b(addiction|addicted|alcohol withdrawal|withdrawal|detox|substance use|drug abuse|drinking too much)\b/, terms: ["addiction", "alcohol", "withdrawal", "substance", "recovery", "support", "safety"] },
  { pattern: /\b(palliative|hospice|end of life|dying at home|comfort care|terminal illness)\b/, terms: ["palliative", "hospice", "end", "life", "dying", "comfort", "care", "pain", "grief"] },
  { pattern: /\b(land record|land records|deed|title deed|property record|property records|inheritance|who owns the land|land boundary|land boundaries)\b/, terms: ["land", "property", "inheritance", "deed", "title", "ownership", "boundary", "records"] },
  { pattern: /\b(community treasury|public money|community money|community fund|community budget|treasury|fees and budget)\b/, terms: ["treasury", "fund", "budget", "fees", "receipts", "ledger", "audit", "public", "money"] },
  { pattern: /\b(cooperative|cooperatives|co-op|coop|shared tools|tool library|shared machine|shared equipment)\b/, terms: ["cooperative", "shared", "tools", "machines", "members", "rules", "maintenance"] },
  { pattern: /\b(bank closed|banks fail|savings|banking|claim|claims|currency fails|money fails|hyperinflation|cash savings)\b/, terms: ["money", "cash", "savings", "bank", "banking", "claim", "records", "barter"] },
  { pattern: /\b(vital records|birth certificate|death certificate|community register|public health records|births and deaths register)\b/, terms: ["vital", "records", "birth", "death", "register", "certificate", "privacy"] },
  { pattern: /\b(outside agencies|aid agency|aid agencies|ngo|ngos|donor|donors|work with aid|without depending)\b/, terms: ["outside", "agencies", "aid", "donor", "agreement", "independence", "transparency"] },
  { pattern: /\b(glass|glassmaking|window glass|window pane|cut a bottle|bottle glass|glazing)\b/, terms: ["glass", "glassmaking", "window", "pane", "glazing", "bottle", "annealing", "kiln"] },
  { pattern: /\b(glue|glues|adhesive|adhesives|hide glue|casein glue|flour paste|make glue)\b/, terms: ["glue", "adhesive", "hide", "casein", "resin", "paste", "clamp", "bond"] },
  { pattern: /\b(paint|paints|pigment|pigments|varnish|varnishes|limewash|linseed oil|wood tar|wood finish|whitewash)\b/, terms: ["paint", "pigment", "varnish", "limewash", "linseed", "tar", "finish", "wood"] },
  { pattern: /\b(paper|papermaking|paper making|make paper|rag paper|handmade paper|writing ink|make ink)\b/, terms: ["paper", "papermaking", "rag", "pulp", "screen", "mold", "deckle", "sizing", "press", "ink", "writing"] },
  { pattern: /\b(printing|printing press|woodblock printing|printing without power|print a book|bookbinding|bind a book|copying without power)\b/, terms: ["printing", "print", "press", "woodblock", "bookbinding", "binding", "copying", "books", "archives"] },
  { pattern: /\b(rumor|rumour|rumors|rumours|fake news|misinformation|disinformation|propaganda|media literacy|verify a claim|check a source|civics)\b/, terms: ["media", "literacy", "rumor", "verify", "sources", "notice", "misinformation", "civics"] },
  { pattern: /\b(mill grain|grinding grain|hand mill|flour|bread|bake bread|baking|flatbread|sourdough|grind corn)\b/, terms: ["milling", "mill", "grind", "flour", "grain", "bread", "baking", "flatbread", "oven"] },
  { pattern: /\b(cheese|yogurt|yoghurt|butter|make cheese|smoke meat|smoking fish|salt meat|cure meat|dried fish|preserve meat|preserve fish|dairy without fridge)\b/, terms: ["dairy", "milk", "cheese", "yogurt", "butter", "meat", "fish", "smoking", "salting", "curing", "drying", "preservation"] },
  { pattern: /\b(plant pests|plant disease|plant diseases|aphids|blight|powdery mildew|tomato blight|crop disease|bugs on plants|neem spray|stored grain pests)\b/, terms: ["plant", "pests", "disease", "aphids", "blight", "mildew", "scouting", "neem", "sanitation"] },
  { pattern: /\b(crop rotation|cover crop|cover crops|green manure|weed control|weeds|weeding|stale seedbed|mulching)\b/, terms: ["rotation", "cover", "crops", "green", "manure", "weed", "weeds", "mulch", "legume", "nitrogen"] },
  { pattern: /\b(greenhouse|greenhouses|cold frame|cold frames|hoop house|polytunnel|season extension|frost protection|start seedlings)\b/, terms: ["greenhouse", "cold", "frame", "hoop", "frost", "season", "extension", "ventilation", "seedlings"] },
  { pattern: /\b(community water|village water|water committee|shared well|community water system|village water system)\b/, terms: ["community", "village", "water", "system", "committee", "shared", "well", "tank", "distribution", "rules"] },
  { pattern: /\b(small dam|dams|reservoir|reservoirs|farm pond|earth pond|check dam|spillway|desalination|seawater|salt water|solar still|reverse osmosis)\b/, terms: ["dam", "pond", "reservoir", "spillway", "catchment", "desalination", "seawater", "solar", "still", "reverse", "osmosis"] },
  { pattern: /\b(backup stove|cook without power|cook without electricity|camp stove|haybox)\b/, terms: ["stove", "stoves", "cooking", "fuel", "field", "crafts", "haybox", "safety"] },
  { pattern: /\b(wet cold|cold and wet|freezing cold|cold weather|winter storm|winter storms)\b/, terms: ["wet", "cold", "hypothermia", "winter", "storms", "exposure", "warm", "shelter", "dry"] },
  { pattern: /\b(household plan|family plan|household emergency plan|one page plan|plan template)\b/, terms: ["household", "plan", "template", "meeting", "roles", "supplies", "records"] },
  { pattern: /\b(practice checklist|checklist|drills|start here|first week|first month|first year)\b/, terms: ["practice", "checklist", "drills", "today", "week", "month", "year", "roadmap"] },
  { pattern: /\b(lookalike|lookalikes|poison hemlock|death cap|destroying angel|false morel|poisonous mushroom|poisonous plant|poisonous lookalike|dangerous lookalike|snake lookalike|spider lookalike|chemical lookalike|antifreeze|rat poison|bleach and ammonia)\b/, terms: ["lookalike", "hemlock", "foxglove", "nightshade", "deathcap", "mushroom", "mushrooms", "snake", "snakes", "spider", "spiders", "chemical", "ammonia", "antifreeze", "poison", "danger"] },
  { pattern: /\b(menstrual|menstruation|period supplies|cloth pads|diaper|diapers|baby waste|nappy|flies|fly control|flooded latrine|latrine in flood|dead animal|dead animals|carcass disposal|high water table|sanitation gap|sanitation gaps)\b/, terms: ["menstrual", "period", "cloth", "pad", "diaper", "baby", "waste", "flies", "fly", "latrine", "flood", "dead", "animal", "burial", "sanitation", "hygiene"] },
  { pattern: /\b(desert water|water in desert|find water in desert|snow|ice|frozen ground|melt snow|melt ice|solar still|dew|transpiration|muddy water|muddy flood|flood water|high altitude|hard condition water|hard-condition water)\b/, terms: ["desert", "snow", "ice", "frozen", "melt", "solar", "still", "dew", "transpiration", "muddy", "turbid", "floodwater", "altitude", "mountain", "water"] },
  { pattern: /\b(medicine label|read a label|drug label|active ingredient|expired medicine|leftover medicine|leftover medicines|oral rehydration|rehydration drink|rehydration solution|ors|infection or allergy|pain without drugs|pain care)\b/, terms: ["medicine", "label", "ingredient", "expiry", "leftover", "rehydration", "ors", "dehydration", "allergy", "infection", "pain", "diarrhea"] },
  { pattern: /\b(dementia|alzheimer|memory loss|wandering|communication board|picture board|cannot speak|can't speak|nonverbal|deaf|hearing loss|stroke communication|child trauma|trauma by age|child grief|children and grief|scared child|teen trauma)\b/, terms: ["dementia", "memory", "wandering", "communication", "board", "picture", "speech", "trauma", "child", "children", "grief", "age", "routine"] },
  { pattern: /\b(chicken care|chickens|poultry|chicken parasites|mites|lice|worms in chickens|coccidiosis|brooding chicks|egg care|egg safety|avian flu|bird flu|slaughter|butchering|butcher an animal|shearing|sheep shearing|wool|raw fleece)\b/, terms: ["chicken", "chickens", "poultry", "parasites", "mites", "lice", "coccidiosis", "brooding", "eggs", "slaughter", "butcher", "shearing", "wool", "fleece"] },
  { pattern: /\b(cooking oil|press oil|oil press|oil pressing|sweetener|sweeteners|honey|molasses|maple syrup|trapping|snaring|snare|edible insects|eat insects|insect food|grasshoppers|crickets|mealworms|termites)\b/, terms: ["oil", "press", "pressing", "honey", "syrup", "sugar", "trapping", "traps", "snare", "insects", "crickets", "grasshoppers", "mealworms", "termites"] },
  { pattern: /\b(fish hooks|fish hook|make a hook|needle|awl|bodkin|field tools|tool making|homemade tools|balance scale|weigh with a scale|rain gauge|raingauge|sundial|sun clock)\b/, terms: ["needle", "awl", "fishhook", "hook", "scale", "balance", "rain", "gauge", "sundial", "sun", "clock", "tool"] },
  { pattern: /\b(community agreement|meeting minutes|court record|mediation record|election record|census|household list|will|wills|inheritance record|shared tool contract|community forms|forms and records|blank forms)\b/, terms: ["form", "forms", "agreement", "minutes", "court", "record", "election", "census", "household", "will", "inheritance", "contract", "shared", "tools"] },
  { pattern: /\b(faith|ritual|worship|prayer|festival|festivals|holiday|holidays|sports day|sports|games day|craft club|craft clubs|guild|celebration|community event|harvest meal)\b/, terms: ["faith", "ritual", "worship", "festival", "holiday", "sports", "games", "craft", "club", "guild", "celebration", "event"] },
  { pattern: /\b(hazard sheet|hazard sheets|regional hazard|earthquake|flood|storm|wildfire|landslide|volcano|volcanic|extreme cold|extreme heat|winter storm|hurricane|typhoon|tornado)\b/, terms: ["hazard", "sheet", "earthquake", "flood", "storm", "wildfire", "landslide", "volcano", "cold", "heat", "plan"] },
  { pattern: /\b(glossary|plain language|definition|definitions|coverage map|library gaps|what is missing|pocket card|pocket cards|first 5 minutes|first five minutes|cheat sheet|quick card)\b/, terms: ["glossary", "coverage", "gaps", "pocket", "card", "cards", "first", "minutes", "reference", "terms"] },
  // Water treatment, water storage, overdose, heat illness, heart, and wounds.
  { pattern: QUERY_PATTERNS.waterTreatment, terms: ["water", "disinfection", "disinfect", "boil", "boiling", "drinking", "chlorine", "bleach", "filter", "filtering", "settle", "straining", "pasteurize", "safe"] },
  { pattern: QUERY_PATTERNS.waterStorage, terms: ["storage", "store", "stored", "supply", "supplies", "container", "containers", "reserve", "reserves", "water", "emergency", "rotate"] },
  { pattern: QUERY_PATTERNS.poisoning, terms: ["poisoning", "overdose", "swallowed", "pills", "tablets", "medicine", "poison", "breathing", "cpr", "vomit", "container", "label"] },
  { pattern: QUERY_PATTERNS.cardiacArrest, terms: ["cpr", "compressions", "breathing", "airway", "unconscious", "unresponsive", "rescue", "respiration"] },
  { pattern: QUERY_PATTERNS.heatIllness, terms: ["heat", "stroke", "heatstroke", "cooling", "cool", "hot", "ice", "shade", "confusion"] },
  { pattern: QUERY_PATTERNS.heart, terms: ["heart", "chest", "pain", "breathing", "fainting", "stroke", "blood", "pressure", "medicine", "chronic"] },
  { pattern: QUERY_PATTERNS.sepsis, terms: ["infection", "fever", "confusion", "breathing", "blood", "pressure", "sick"] },
  { pattern: QUERY_PATTERNS.dehydration, terms: ["rehydration", "dehydration", "diarrhea", "vomiting", "fluid", "sips", "medicine", "danger"] },
  { pattern: QUERY_PATTERNS.sharpWound, terms: ["bleeding", "bleed", "wound", "pressure", "tourniquet", "dressing", "bandage", "trauma", "heavy"] }
];

// Curated best-guide pins for plain-language and urgent queries. They do not
// replace search scoring: they move the best matching section of the named
// guide to the first result card. Search stays local, fixed, and deterministic.
const QUERY_GUIDE_RULES = [
  {
    pattern: QUERY_PATTERNS.dogIllness,
    guides: ["21-animal-health-feed/06-working-dogs-livestock-guardians"]
  },
  {
    pattern: QUERY_PATTERNS.birdIllness,
    guides: ["21-animal-health-feed/07-poultry-care-parasites"]
  },
  {
    pattern: QUERY_PATTERNS.livestockIllness,
    guides: ["21-animal-health-feed/01-livestock-health-vet-kit"]
  },
  {
    pattern: QUERY_PATTERNS.allergic,
    unless: QUERY_PATTERNS.animal,
    guides: ["01-medical-tccc/04-wounds-bites-austere"]
  },
  {
    pattern: QUERY_PATTERNS.cardiacArrest,
    guides: ["01-medical-tccc/02-airway-cpr"]
  },
  {
    pattern: QUERY_PATTERNS.poisoning,
    unless: [QUERY_PATTERNS.animal, /\bblood poisoning\b/],
    guides: ["01-medical-tccc/06-poisoning-overdose"]
  },
  {
    pattern: QUERY_PATTERNS.heatIllness,
    unless: QUERY_PATTERNS.animal,
    guides: ["01-medical-tccc/03-environmental-burns"]
  },
  {
    pattern: QUERY_PATTERNS.heart,
    unless: QUERY_PATTERNS.animal,
    guides: ["09-long-term-health/01-chronic-illness-medicines"]
  },
  {
    pattern: QUERY_PATTERNS.sepsis,
    unless: QUERY_PATTERNS.animal,
    guides: ["09-long-term-health/08-home-infection-control"]
  },
  {
    pattern: QUERY_PATTERNS.dehydration,
    unless: QUERY_PATTERNS.animal,
    guides: ["09-long-term-health/09-medicine-label-rehydration-pain"]
  },
  {
    pattern: QUERY_PATTERNS.waterTreatment,
    // Hard-condition water, storage, and animal water questions use other guides.
    unless: [QUERY_PATTERNS.animal, /\b(desert|snow|snowpack|ice|frozen|flood|floods|floodwater|seawater|saltwater|salt water|coastal|high altitude|mountain|rainwater|rain water|store|storing|storage|supply|supplies|reserve|reserves|container|containers|barrel|barrels|tank|tanks)\b/],
    guides: ["02-water-sanitation/01-water-disinfection"]
  },
  {
    pattern: QUERY_PATTERNS.waterStorage,
    unless: QUERY_PATTERNS.animal,
    guides: ["02-water-sanitation/02-water-storage-supply"]
  },
  {
    pattern: QUERY_PATTERNS.childIllness,
    guides: ["22-family-mind/01-child-health-illness"]
  },
  {
    pattern: /\b(dog|cat|bat|fox|monkey|rat|mouse|animal|snake|spider|scorpion)\s*(bite|bites)\b|\b(bite|bites|bitten)\b.{0,15}\b(dog|cat|bat|fox|monkey|rat|mouse|animal|snake|spider|scorpion)\b/,
    guides: ["01-medical-tccc/04-wounds-bites-austere"]
  },
  {
    pattern: QUERY_PATTERNS.sharpWound,
    guides: ["01-medical-tccc/01-bleeding-trauma"]
  },
  {
    pattern: QUERY_PATTERNS.cutBodyPart,
    guides: ["01-medical-tccc/01-bleeding-trauma"]
  },
  {
    pattern: /\b(earthquake|earthquakes|tsunami|tsunamis|landslide|landslides|mudslide|mudslides)\b/,
    unless: /\b(wildfire|volcano|volcanic|winter storm|hurricane|typhoon|tornado|hazard|plan|prepared)\b/,
    guides: ["19-disaster-response/01-earthquakes-tsunamis-landslides"]
  },
  {
    pattern: /\b(flood|floods|flooding|flash flood|flash floods)\b/,
    unless: /\b(water|wildfire|volcano|volcanic|winter storm|hurricane|typhoon|tornado|hazard sheet|hazard sheets|regional hazard)\b/,
    guides: ["14-weather-navigation/02-floods-flash-floods"]
  },
  {
    pattern: /\b(wildfire|wildfires)\b/,
    unless: /\b(landslide|volcano|volcanic|winter storm|hurricane|typhoon|tornado|hazard sheet|hazard sheets|regional hazard)\b/,
    guides: ["14-weather-navigation/03-wildfire-smoke-evacuation"]
  },
  {
    pattern: /\b(winter storm|winter storms|cold weather travel|snowstorm|blizzard)\b/,
    unless: /\b(landslide|volcano|volcanic|wildfire|hurricane|typhoon|tornado|hazard sheet|hazard sheets|regional hazard)\b/,
    guides: ["14-weather-navigation/04-winter-storms-cold-travel"]
  }
];


const START_STORAGE_KEY = "osb.startChecklist.v1";
const START_STAGES = [
  {
    id: "today",
    title: "Today",
    subtitle: "First hours",
    tasks: [
      { id: "today-1", text: "Stop severe bleeding and practice CPR compressions.", search: "severe bleeding CPR" },
      { id: "today-2", text: "Make water safe: boil 1 minute at a rolling boil (3 minutes above 2,000 m / 6,500 ft).", search: "water disinfection" },
      { id: "today-3", text: "Check every person in the home: children, older adults, pregnant people, and anyone with a disability.", search: "vulnerable people mutual aid" },
      { id: "today-4", text: "Set up a safe toilet and handwashing place away from water and food.", search: "sanitation hygiene" },
      { id: "today-5", text: "Write or update the one-page household plan.", search: "household plan template one page" }
    ]
  },
  {
    id: "week",
    title: "First week",
    subtitle: "Cover the basics",
    tasks: [
      { id: "week-1", text: "Hold a 30-minute household and neighbor meeting. Give everyone a role and a backup.", search: "neighborhood emergency plan" },
      { id: "week-2", text: "Cook one full meal outdoors on your backup stove or fire.", search: "field crafts stoves" },
      { id: "week-3", text: "Run a first-aid drill: bleeding, choking, CPR, and recovery position.", search: "CPR choking recovery position" },
      { id: "week-4", text: "Treat and store one full day of water in clean, covered containers.", search: "water storage supply" },
      { id: "week-5", text: "Write your meeting routes on a paper map and test your radio.", search: "map compass radio" }
    ]
  },
  {
    id: "month",
    title: "First month",
    subtitle: "Build daily systems",
    tasks: [
      { id: "month-1", text: "Build or improve one water source: rain catchment, protected well, or safe storage.", search: "rainwater harvesting" },
      { id: "month-2", text: "Fix drafts, leaks, or a dangerous stove.", search: "weatherize roof leak stove" },
      { id: "month-3", text: "Start compost and plant fast-growing food and staple seed.", search: "compost garden calories" },
      { id: "month-4", text: "Set up a cold box, evaporative cooler, or root storage plan.", search: "root cellar cold storage" },
      { id: "month-5", text: "Learn one skill from a neighbor and teach one skill back.", search: "apprenticeships skill teaching" }
    ]
  },
  {
    id: "year",
    title: "First year",
    subtitle: "Thrive and teach",
    tasks: [
      { id: "year-1", text: "Grow and eat one staple crop you planted yourself, and save its seed.", search: "staple crops saving seed" },
      { id: "year-2", text: "Check animal health, feed, and water with a local keeper.", search: "livestock health vet kit" },
      { id: "year-3", text: "Practice your disaster plan for the hazard where you live.", search: "earthquake hurricane chemical disaster" },
      { id: "year-4", text: "Write land, property, and inheritance records or community rules.", search: "land property inheritance records" },
      { id: "year-5", text: "Start or join a library, seed bank, or tool cooperative. Teach someone to read or do a task.", search: "community library cooperatives shared tools" }
    ]
  }
];

const APP_VERSION = "offline-survival-v20";
const PERSONAL_STORAGE_KEY = "osb.personal.v1";
const SETTINGS_STORAGE_KEY = "osb.settings.v1";
const DEFAULT_SETTINGS = {
  textSize: "md",
  theme: "dark",
  narrow: false,
  lite: false,
  language: "en"
};

// Fixed question tree for the emergency helper. No AI and no free text:
// each button opens a named guide.
const HELPER_TREE = {
  root: {
    question: "What is the main problem now?",
    options: [
      { label: "Heavy bleeding", result: { guide: "01-medical-tccc/01-bleeding-trauma", title: "Stop severe bleeding", tip: "Press hard on the wound. Add layers. Do not remove soaked dressings." } },
      { label: "Not breathing, choking, or passed out", next: "breathing" },
      { label: "Burns or scalds", result: { guide: "01-medical-tccc/03-environmental-burns", title: "Cool a burn safely", tip: "Cool with clean running water. Do not put butter, oil, or ice on it." } },
      { label: "Smoke, fire, or fumes", result: { guide: "03-shelter-fire-cold/03-cold-heat-co", title: "Get to clean air", tip: "Leave smoke or fumes first. Never burn charcoal or run a generator indoors." } },
      { label: "Hurt, broken bone, or bite", next: "injury" },
      { label: "Someone is sick", next: "sick" },
      { label: "Child or baby problem", next: "child" },
      { label: "Water, food, shelter, or toilet", next: "basics" },
      { label: "People, rules, or records", next: "community" }
    ]
  },
  breathing: {
    question: "What is happening with breathing?",
    options: [
      { label: "Not breathing", result: { guide: "01-medical-tccc/02-airway-cpr", title: "Start CPR now", tip: "Push hard and fast in the center of the chest. Follow the guide for the right rate and depth.", alt: ["01-medical-tccc/01-bleeding-trauma"] } },
      { label: "Choking but awake", result: { guide: "01-medical-tccc/02-airway-cpr", title: "Help a choking person", tip: "Give back blows and abdominal thrusts. For a baby, use back blows and chest thrusts." } },
      { label: "Passed out but breathing", result: { guide: "01-medical-tccc/02-airway-cpr", title: "Recovery position", tip: "Roll the person onto their side and watch breathing until help is no longer needed." } },
      { label: "Back", back: true }
    ]
  },
  injury: {
    question: "What is the injury?",
    options: [
      { label: "Deep cut or wound", result: { guide: "01-medical-tccc/04-wounds-bites-austere", title: "Clean and cover a wound", tip: "Stop bleeding with pressure, flush with clean water, and cover with a clean dressing.", alt: ["01-medical-tccc/01-bleeding-trauma"] } },
      { label: "Broken bone or sprain", result: { guide: "09-long-term-health/06-splints-casts-rehab", title: "Splint and support the limb", tip: "Support the limb, check fingers or toes, and avoid straightening a bent bone." } },
      { label: "Snakebite or animal bite", result: { guide: "01-medical-tccc/04-wounds-bites-austere", title: "Care for a bite", tip: "Wash with soap and water. Keep the person calm and still. Do not cut or suck the wound." } },
      { label: "Burn or scald", result: { guide: "01-medical-tccc/03-environmental-burns", title: "Cool a burn safely", tip: "Use clean running water. Remove rings and tight items before swelling starts." } },
      { label: "Back", back: true }
    ]
  },
  sick: {
    question: "Who is sick?",
    options: [
      { label: "Adult", next: "adult_sick" },
      { label: "Child or baby", next: "child" },
      { label: "Elder or disabled person", result: { guide: "09-long-term-health/05-elders-disability-home-care", title: "Home care for elders and disabled people", tip: "Check drinking, eating, medicines, skin, and confusion. Look for danger signs." } },
      { label: "Back", back: true }
    ]
  },
  adult_sick: {
    question: "What is the main sign?",
    options: [
      { label: "Fever, cough, or infection", result: { guide: "09-long-term-health/08-home-infection-control", title: "Stop infection at home", tip: "Separate the sick person, ventilate, wash hands, and watch for danger signs.", alt: ["09-long-term-health/01-chronic-illness-medicines"] } },
      { label: "Diarrhea or vomiting", result: { guide: "09-long-term-health/09-medicine-label-rehydration-pain", title: "Rehydration and medicine labels", tip: "Give small sips often. Learn the dehydration signs and how to read a label." } },
      { label: "Chest pain or trouble speaking", result: { guide: "09-long-term-health/01-chronic-illness-medicines", title: "Long-term illness and medicines", tip: "Keep the person still and calm. Follow their care plan. Watch breathing and consciousness." } },
      { label: "Toothache", result: { guide: "09-long-term-health/02-dental-pain-prevention", title: "Dental pain care", tip: "Rinse with warm salt water. Do not put aspirin on the gum. Keep the mouth clean." } },
      { label: "Very sad, afraid, or in crisis", result: { guide: "22-family-mind/04-long-term-mental-health", title: "Mental health and suicide safety", tip: "Stay with the person. Listen. Remove means of harm. Build a simple safety plan." } },
      { label: "Back", back: true }
    ]
  },
  child: {
    question: "What is the child's problem?",
    options: [
      { label: "Fever, diarrhea, or not eating", result: { guide: "22-family-mind/01-child-health-illness", title: "Child illness and danger signs", tip: "Watch fast breathing, poor feeding, lethargy, and convulsions. Use ORS early.", alt: ["09-long-term-health/09-medicine-label-rehydration-pain"] } },
      { label: "Not breathing or choking", result: { guide: "01-medical-tccc/02-airway-cpr", title: "Child CPR and choking", tip: "Follow the guide for child and baby CPR, back blows, and chest thrusts." } },
      { label: "Scared, grieving, or acting differently", result: { guide: "22-family-mind/08-child-trauma-by-age", title: "Child trauma by age", tip: "Keep routines, give honest simple words, and stay close. Match the response to the child's age." } },
      { label: "Baby coming now", result: { guide: "09-long-term-health/04-pregnancy-birth-newborn", title: "Birth and newborn care", tip: "Read the danger signs and prepare a clean, warm place. Follow the guide step by step." } },
      { label: "Back", back: true }
    ]
  },
  basics: {
    question: "What do you need most?",
    options: [
      { label: "Safe drinking water", result: { guide: "02-water-sanitation/01-water-disinfection", title: "Make water safe", tip: "Boil 1 minute at a rolling boil, or 3 minutes above 2,000 m (6,500 ft), or use a tested filter or chlorine method.", alt: ["10-water-at-home/10-hard-condition-water"] } },
      { label: "Find water in desert, snow, or flood", result: { guide: "10-water-at-home/10-hard-condition-water", title: "Hard-condition water", tip: "Use the right method for desert, high mountain, frozen ground, or muddy flood water." } },
      { label: "Food or food safety", result: { guide: "04-food-foraging/01-food-safety-supply", title: "Food safety and supply", tip: "Count days of food. Keep raw and cooked food apart. When in doubt, throw it out." } },
      { label: "Shelter, warmth, or cold", result: { guide: "03-shelter-fire-cold/01-shelter-exposure", title: "Shelter and warmth", tip: "Get dry, insulate from the ground, and block wind. Watch for shivering and confusion.", alt: ["03-shelter-fire-cold/03-cold-heat-co"] } },
      { label: "Toilet, waste, or hygiene", result: { guide: "02-water-sanitation/05-sanitation-gaps", title: "Sanitation gaps", tip: "Keep waste away from water and food. Cover waste, wash hands, and protect privacy.", alt: ["02-water-sanitation/03-sanitation-hygiene"] } },
      { label: "Power, light, or fuel", result: { guide: "11-energy-heat/06-lighting-candles-lamps", title: "Lighting and fuel safety", tip: "Use safe lamps, store fuel away from living space, and never burn fuel indoors without venting.", alt: ["05-radio-solar-repair/03-solar-batteries"] } },
      { label: "Back", back: true }
    ]
  },
  community: {
    question: "What do you need to handle?",
    options: [
      { label: "Conflict or an unsafe person", result: { guide: "07-people-community/03-conflict-deescalation-scams", title: "De-escalation and safety", tip: "Keep distance, stay calm, and use witnesses. Write down what happened.", alt: ["17-community-safety/02-community-safety-without-weapons"] } },
      { label: "Land, property, or inheritance", result: { guide: "23-governance-finance/01-land-property-inheritance-records", title: "Land and property records", tip: "Write boundaries, witnesses, dates, and copies. Keep records in a safe dry place." } },
      { label: "Shared money, tools, or forms", result: { guide: "23-governance-finance/07-community-forms-templates", title: "Forms and records", tip: "Use open books, written rules, witnesses, and fill-in forms.", alt: ["23-governance-finance/02-community-treasury-public-money", "23-governance-finance/03-cooperatives-shared-tools"] } },
      { label: "Rumor or false news", result: { guide: "16-learning-culture/09-media-literacy-rumor-control", title: "Check a claim", tip: "Find the source, check the date, compare with another source, and write down what is confirmed." } },
      { label: "Death, grief, or burial", result: { guide: "17-community-safety/08-death-grief-burial", title: "Death, grief, and burial", tip: "Treat the body with care and dignity. Protect water and distance graves from wells." } },
      { label: "Back", back: true }
    ]
  }
};

const state = {
  index: null,
  manualById: new Map(),
  chunksByManual: new Map(),
  searchChunks: [],
  keyDocFreq: new Map(),
  vocabKeys: new Set(),
  chunkCount: 0,
  query: "",
  activeCategory: "all",
  activeConfidence: "all",
  activeSection: "all",
  checklist: {},
  personal: { bookmarks: {}, practiced: {}, notes: {} },
  settings: { ...DEFAULT_SETTINGS },
  helperNode: "root",
  helperTrail: [],
  browseTab: "az",
  browseFilter: "",
  manifest: null,
  loadedCategoryId: null,
  currentManualId: null,
  singleFile: false,
  languages: [{ code: "en", name: "English" }],
  lastFocused: null
};

const els = {};

function byId(id) {
  return document.getElementById(id);
}

function cacheElements() {
  els.appShell = byId("app-shell");
  els.firstCard = byId("first-card");
  els.banner = byId("banner");
  els.bannerText = byId("banner-text");
  els.bannerClose = byId("banner-close");
  els.mainMenu = byId("main-menu");
  els.browseOpen = byId("browse-open");
  els.offlineOpen = byId("offline-open");
  els.displayOpen = byId("display-open");
  els.filtersToggle = byId("filters-toggle");
  els.filtersDrawer = byId("filter-drawer");
  els.filtersCount = byId("filters-count");
  els.startPanel = byId("start-panel");
  els.startProgress = byId("start-progress");
  els.startStages = byId("start-stages");
  els.startToggle = byId("start-toggle");
  els.startToggleLabel = byId("start-toggle-label");
  els.startBody = byId("start-body");
  els.startPrint = byId("start-print");
  els.startReset = byId("start-reset");
  els.helperReset = byId("helper-reset");
  els.helperQuestion = byId("helper-question");
  els.helperOptions = byId("helper-options");
  els.helperResult = byId("helper-result");
  els.searchInput = byId("search-input");
  els.searchClear = byId("search-clear");
  els.categorySelect = byId("category-select");
  els.confidenceSelect = byId("confidence-select");
  els.sectionSelect = byId("section-select");
  els.quickArea = byId("quick-area");
  els.quickPrompts = byId("quick-prompts");
  els.morePromptsToggle = byId("more-prompts-toggle");
  els.morePrompts = byId("more-prompts");
  els.searchMeta = byId("search-meta");
  els.activeFilters = byId("active-filters");
  els.searchResults = byId("search-results");
  els.searchEmpty = byId("search-empty");
  els.indexError = byId("index-error");
  els.footerStorage = byId("footer-storage");
  els.manualModal = byId("manual-modal");
  els.manualModalCategory = byId("manual-modal-category");
  els.manualModalTitle = byId("manual-modal-title");
  els.manualModalMeta = byId("manual-modal-meta");
  els.manualModalClose = byId("manual-modal-close");
  els.manualModalBookmark = byId("manual-modal-bookmark");
  els.manualModalPracticed = byId("manual-modal-practiced");
  els.manualModalCard = byId("manual-modal-card");
  els.manualModalPrint = byId("manual-modal-print");
  els.manualModalToc = byId("manual-modal-toc");
  els.manualModalWarnings = byId("manual-modal-warnings");
  els.manualNotesWrap = byId("manual-notes-wrap");
  els.manualModalNotes = byId("manual-modal-notes");
  els.manualNotesStatus = byId("manual-notes-status");
  els.manualModalContent = byId("manual-modal-content");
  els.browseModal = byId("browse-modal");
  els.browseClose = byId("browse-close");
  els.browseFilter = byId("browse-filter");
  els.browseContent = byId("browse-content");
  els.browseTabs = Array.from(document.querySelectorAll("[data-browse-tab]"));
  els.browsePrintIndex = byId("browse-print-index");
  els.browsePrintForms = byId("browse-print-forms");
  els.browsePrintBook = byId("browse-print-book");
  els.offlineModal = byId("offline-modal");
  els.offlineClose = byId("offline-close");
  els.offlineStatus = byId("offline-status");
  els.offlineResults = byId("offline-results");
  els.offlineRun = byId("offline-run");
  els.displayModal = byId("display-modal");
  els.displayClose = byId("display-close");
  els.settingNarrow = byId("setting-narrow");
  els.settingLite = byId("setting-lite");
  els.liteNote = byId("lite-note");
  els.languageSelect = byId("language-select");
  els.languageNote = byId("language-note");
  els.dataExport = byId("data-export");
  els.dataImportFile = byId("data-import-file");
  els.dataBox = byId("data-box");
  els.dataImportText = byId("data-import-text");
  els.dataStatus = byId("data-status");
  els.displayVersion = byId("display-version");
  els.textSizeButtons = Array.from(document.querySelectorAll("[data-text-size]"));
  els.themeButtons = Array.from(document.querySelectorAll("[data-theme-choice]"));
  els.printCard = byId("print-card");
  els.printBook = byId("print-book");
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

// Bounded edit distance check for small spelling mistakes. This is plain
// string comparison, not AI.
function levenshteinWithin(a, b, maxDistance) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > maxDistance) return false;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const value = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
      current[j] = value;
      if (value < rowMin) rowMin = value;
    }
    if (rowMin > maxDistance) return false;
    previous = current;
  }
  return previous[b.length] <= maxDistance;
}

function findFuzzyKeys(token) {
  if (!state.vocabKeys || !state.vocabKeys.size) return [];
  const keys = Array.from(tokenKeys(token));
  if (keys.some((key) => state.vocabKeys.has(key))) return [];
  const maxDistance = token.length >= 7 ? 2 : 1;
  const found = new Map();
  for (const key of keys) {
    if (key.length < 4) continue;
    for (const known of state.vocabKeys) {
      if (known.length < 4 || known === key) continue;
      if (Math.abs(known.length - key.length) > maxDistance) continue;
      if (!levenshteinWithin(key, known, maxDistance)) continue;
      const previous = found.get(known);
      const distance = Math.abs(known.length - key.length);
      if (previous === undefined || distance < previous) found.set(known, distance);
    }
  }
  return Array.from(found.keys()).slice(0, 3);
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
  tokens.forEach((token) => {
    if (token.length < 4) return;
    findFuzzyKeys(token).forEach((key) => addTerm(key, "fuzzy"));
  });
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
  const pinGuides = [];
  QUERY_GUIDE_RULES.forEach((rule) => {
    if (!rule.pattern.test(normalized)) return;
    const unlessPatterns = rule.unless ? (Array.isArray(rule.unless) ? rule.unless : [rule.unless]) : [];
    if (unlessPatterns.some((pattern) => pattern.test(normalized))) return;
    rule.guides.forEach((guideId) => {
      if (!pinGuides.includes(guideId)) pinGuides.push(guideId);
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
    phraseRegex,
    pinGuides
  };
}

/* ---------- Saved settings, personal shelf, and backups ---------- */

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function normalizeChecklist(value) {
  const allowed = new Set();
  START_STAGES.forEach((stage) => stage.tasks.forEach((task) => allowed.add(task.id)));
  const clean = {};
  if (!value || typeof value !== "object") return clean;
  Object.keys(value).forEach((key) => {
    if (allowed.has(key) && value[key] === true) clean[key] = true;
  });
  return clean;
}

function normalizePersonal(value) {
  const clean = { bookmarks: {}, practiced: {}, notes: {} };
  if (!value || typeof value !== "object") return clean;
  const bookmarks = value.bookmarks && typeof value.bookmarks === "object" ? value.bookmarks : {};
  Object.keys(bookmarks).forEach((id) => {
    if (bookmarks[id] === true && /^[A-Za-z0-9_./-]+$/.test(id)) clean.bookmarks[id] = true;
  });
  const practiced = value.practiced && typeof value.practiced === "object" ? value.practiced : {};
  Object.keys(practiced).forEach((id) => {
    const date = practiced[id];
    if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && /^[A-Za-z0-9_./-]+$/.test(id)) clean.practiced[id] = date;
  });
  const notes = value.notes && typeof value.notes === "object" ? value.notes : {};
  Object.keys(notes).forEach((id) => {
    if (typeof notes[id] === "string" && notes[id].trim() && /^[A-Za-z0-9_./-]+$/.test(id)) clean.notes[id] = notes[id].slice(0, 20000);
  });
  return clean;
}

function normalizeSettings(value) {
  const clean = { ...DEFAULT_SETTINGS };
  if (!value || typeof value !== "object") return clean;
  if (["sm", "md", "lg", "xl"].includes(value.textSize)) clean.textSize = value.textSize;
  if (["dark", "light", "contrast"].includes(value.theme)) clean.theme = value.theme;
  if (typeof value.narrow === "boolean") clean.narrow = value.narrow;
  if (typeof value.lite === "boolean") clean.lite = value.lite;
  if (typeof value.language === "string" && /^[a-z]{2}(-[A-Za-z]{2})?$/.test(value.language)) clean.language = value.language;
  return clean;
}

function loadPersonal() {
  try {
    const raw = window.localStorage.getItem(PERSONAL_STORAGE_KEY);
    state.personal = normalizePersonal(raw ? JSON.parse(raw) : null);
  } catch (error) {
    state.personal = normalizePersonal(null);
  }
}

function savePersonal() {
  try {
    window.localStorage.setItem(PERSONAL_STORAGE_KEY, JSON.stringify(state.personal));
  } catch (error) {
    // Personal data stays on this device only and saving is best-effort.
  }
}

function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    state.settings = normalizeSettings(raw ? JSON.parse(raw) : null);
  } catch (error) {
    state.settings = normalizeSettings(null);
  }
}

function saveSettings() {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state.settings));
  } catch (error) {
    // Display settings are best-effort and stay on this device only.
  }
}

async function loadLanguageRegistry() {
  if (state.singleFile) return;
  try {
    const response = await fetch("./lang/index.json", { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    if (!data || !Array.isArray(data.languages)) return;
    const languages = [];
    data.languages.forEach((item) => {
      if (!item || typeof item.code !== "string" || !/^[a-z]{2}(-[A-Za-z]{2})?$/.test(item.code)) return;
      if (typeof item.name !== "string" || !item.name.trim()) return;
      const entry = { code: item.code, name: item.name.trim() };
      if (typeof item.index === "string" && /^[A-Za-z0-9_.-]+\.json$/.test(item.index)) entry.index = item.index;
      if (typeof item.note === "string") entry.note = item.note;
      if (!languages.some((language) => language.code === entry.code)) languages.push(entry);
    });
    if (languages.length) state.languages = languages;
  } catch (error) {
    // English only when no language registry is available.
  }
}

function renderLanguageOptions() {
  if (!els.languageSelect) return;
  const current = state.settings.language || "en";
  els.languageSelect.innerHTML = "";
  state.languages.forEach((language) => {
    const option = document.createElement("option");
    option.value = language.code;
    option.textContent = language.name;
    els.languageSelect.appendChild(option);
  });
  if (!state.languages.some((language) => language.code === current)) {
    state.settings.language = "en";
  }
  els.languageSelect.value = state.settings.language;
}

function applySettings() {
  const root = document.documentElement;
  root.dataset.textSize = state.settings.textSize;
  root.dataset.theme = state.settings.theme;
  root.dataset.width = state.settings.narrow ? "narrow" : "wide";
  els.textSizeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.textSize === state.settings.textSize));
  });
  els.themeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === state.settings.theme));
  });
  if (els.settingNarrow) els.settingNarrow.checked = Boolean(state.settings.narrow);
  if (els.settingLite) {
    els.settingLite.checked = Boolean(state.settings.lite);
    els.settingLite.disabled = state.singleFile;
  }
  if (els.liteNote) {
    if (state.singleFile) {
      els.liteNote.textContent = "Low-memory mode is not used in the single-file copy. The whole index is inside this file.";
    } else if (state.settings.lite) {
      els.liteNote.textContent = "Low-memory mode is on. Pick one category to load its guides. Search and browse work inside that category. Turn this off to search all categories at once.";
    } else {
      els.liteNote.textContent = "Uses smaller data files for old phones. Pick a category, then search or browse. To search all categories at once, turn this off.";
    }
  }
  if (els.displayVersion) els.displayVersion.textContent = APP_VERSION;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute("content", state.settings.theme === "light" ? "#f5f1e8" : (state.settings.theme === "contrast" ? "#000000" : "#0b100e"));
  }
  renderLanguageOptions();
  if (els.languageNote) {
    const active = state.languages.find((language) => language.code === state.settings.language);
    const hasPacks = state.languages.some((language) => language.index);
    if (active && active.index) {
      els.languageNote.textContent = `Language pack: ${active.name}. Guides in this pack replace the English library. Switch back to English at any time.`;
    } else if (hasPacks) {
      els.languageNote.textContent = "Guides are in English. Choose a language pack to load translated guides. Language packs use the full index, not low-memory mode.";
    } else {
      els.languageNote.textContent = "Guides are in English. No translated pack is installed yet. See web-app/lang/README.md to add one.";
    }
  }
}

function getManualTitle(manualId) {
  const manual = state.manualById.get(manualId);
  if (manual) return manual.title;
  return String(manualId || "").split("/").pop().replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function downloadText(filename, text) {
  try {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch (error) {
    return false;
  }
}

function exportData() {
  const payload = {
    app: "Offline Survival Brain",
    version: APP_VERSION,
    exported: new Date().toISOString(),
    checklist: state.checklist,
    personal: state.personal,
    settings: state.settings
  };
  const text = JSON.stringify(payload, null, 2);
  if (els.dataBox) els.dataBox.value = text;
  const downloaded = downloadText(`offline-survival-brain-backup-${todayIso()}.json`, text);
  if (els.dataStatus) {
    els.dataStatus.textContent = downloaded
      ? "Backup exported. The box has the same text, and a file was downloaded."
      : "Backup written to the box. Select the text and copy it to keep a copy.";
  }
  announce("Backup exported.");
}

function applyImportedData(input) {
  const oldLite = state.settings.lite;
  const oldLanguage = state.settings.language;
  state.checklist = normalizeChecklist(input.checklist);
  state.personal = normalizePersonal(input.personal);
  state.settings = normalizeSettings(input.settings);
  saveChecklist();
  savePersonal();
  saveSettings();
  applySettings();
  renderStartChecklist();
  if (state.currentManualId && !els.manualModal.hidden) updateManualPersonalUi(state.currentManualId);
  if (els.dataStatus) els.dataStatus.textContent = "Backup imported. Ticks, bookmarks, notes, and settings are updated on this device.";
  announce("Backup imported.");
  if (!state.singleFile && (oldLite !== state.settings.lite || oldLanguage !== state.settings.language)) {
    loadIndex();
  }
}

function importDataText(text) {
  const raw = String(text || "").trim();
  if (!raw) {
    if (els.dataStatus) els.dataStatus.textContent = "Paste a backup in the box first, or choose a backup file.";
    return;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    if (els.dataStatus) els.dataStatus.textContent = "That is not valid backup text. Paste the whole exported box.";
    return;
  }
  if (!parsed || typeof parsed !== "object" || (!("checklist" in parsed) && !("personal" in parsed) && !("settings" in parsed))) {
    if (els.dataStatus) els.dataStatus.textContent = "That is not an Offline Survival Brain backup.";
    return;
  }
  if (!window.confirm("Replace ticks, bookmarks, notes, and display settings on this device with this backup?")) return;
  applyImportedData(parsed);
}

/* ---------- Dialog helpers ---------- */

function allModals() {
  return [els.manualModal, els.browseModal, els.offlineModal, els.displayModal].filter(Boolean);
}

function openModal(modal, options) {
  if (!modal) return;
  const opts = options || {};
  if (!state.modalStack) state.modalStack = [];
  if (!state.modalStack.length && !opts.keepFocus) state.lastFocused = document.activeElement;
  if (!state.modalStack.includes(modal)) state.modalStack.push(modal);
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeModal(modal, restoreFocus = true) {
  if (!modal || modal.hidden) return;
  if (!state.modalStack) state.modalStack = [];
  state.modalStack = state.modalStack.filter((item) => item !== modal);
  modal.hidden = true;
  if (state.modalStack.length) return;
  document.body.style.overflow = "";
  if (modal === els.manualModal) document.title = "Offline Survival Brain";
  if (restoreFocus) {
    let target = state.lastFocused;
    const menuSummary = els.mainMenu ? els.mainMenu.querySelector("summary") : null;
    if (target && els.mainMenu && els.mainMenu.contains(target) && !els.mainMenu.open) target = menuSummary;
    if (target && target.offsetParent === null && menuSummary) target = menuSummary;
    if (target && typeof target.focus === "function") target.focus();
    state.lastFocused = null;
  }
}

function topModal() {
  if (!state.modalStack || !state.modalStack.length) return null;
  return state.modalStack[state.modalStack.length - 1];
}

/* ---------- Emergency helper ---------- */

function renderHelper() {
  if (!els.helperOptions) return;
  const node = HELPER_TREE[state.helperNode] || HELPER_TREE.root;
  els.helperQuestion.textContent = node.question;
  els.helperOptions.innerHTML = "";
  els.helperResult.hidden = true;
  els.helperResult.innerHTML = "";
  els.helperReset.hidden = state.helperNode === "root";
  node.options.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "helper-btn";
    button.textContent = option.label;
    button.addEventListener("click", () => {
      if (option.next) {
        state.helperTrail.push(state.helperNode);
        state.helperNode = option.next;
        renderHelper();
        return;
      }
      if (option.back) {
        state.helperNode = state.helperTrail.pop() || "root";
        renderHelper();
        return;
      }
      if (option.result) showHelperResult(option.result);
    });
    els.helperOptions.appendChild(button);
  });
}

function showHelperResult(result) {
  els.helperOptions.innerHTML = "";
  els.helperQuestion.textContent = "Start with this guide:";
  els.helperReset.hidden = false;
  els.helperResult.innerHTML = "";
  const tip = document.createElement("p");
  tip.className = "helper-tip";
  tip.textContent = result.tip;
  const open = document.createElement("button");
  open.type = "button";
  open.className = "action-btn";
  open.dataset.openGuide = result.guide;
  open.textContent = `Open: ${getManualTitle(result.guide)}`;
  const actions = document.createElement("div");
  actions.className = "helper-result-actions";
  actions.appendChild(open);
  const back = document.createElement("button");
  back.type = "button";
  back.className = "action-btn secondary";
  back.textContent = "Back";
  back.addEventListener("click", () => {
    state.helperNode = state.helperTrail.pop() || "root";
    renderHelper();
  });
  actions.appendChild(back);
  els.helperResult.appendChild(tip);
  els.helperResult.appendChild(actions);
  const alternatives = Array.isArray(result.alt) ? result.alt.filter((id) => id !== result.guide) : [];
  if (alternatives.length) {
    const altWrap = document.createElement("div");
    altWrap.className = "helper-alt";
    const label = document.createElement("span");
    label.textContent = "Also useful: ";
    altWrap.appendChild(label);
    alternatives.forEach((id) => {
      const altButton = document.createElement("button");
      altButton.type = "button";
      altButton.className = "link-btn";
      altButton.dataset.openGuide = id;
      altButton.textContent = getManualTitle(id);
      altWrap.appendChild(altButton);
    });
    els.helperResult.appendChild(altWrap);
  }
  const note = document.createElement("p");
  note.className = "form-note";
  note.textContent = "Not sure? Type your question in the search box below.";
  els.helperResult.appendChild(note);
  els.helperResult.hidden = false;
}

/* ---------- Offline self-test ---------- */

function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(value < 10240 ? 1 : 0)} KB`;
  return `${(value / (1024 * 1024)).toFixed(value < 10 * 1024 * 1024 ? 2 : 1)} MB`;
}

async function runOfflineCheck() {
  if (!els.offlineStatus) return;
  els.offlineStatus.textContent = "Running check…";
  els.offlineStatus.dataset.state = "checking";
  const rows = [];
  const addRow = (label, value, tone) => rows.push({ label, value, tone: tone || "info" });
  let ready = false;
  let headline = "";

  if (state.singleFile) {
    const count = state.index ? (state.index.manual_count || state.index.manuals.length) : 0;
    addRow("Copy type", "Single-file HTML", "ok");
    addRow("Manuals loaded", count ? String(count) : "Not loaded", count ? "ok" : "warn");
    addRow("Network needed", "None — the index is inside this file", "ok");
    addRow("App version", APP_VERSION, "ok");
    ready = Boolean(count);
    headline = ready ? "Ready offline. This single file needs no cache or network." : "Manuals are not loaded yet. Reload this file.";
  } else {
    const online = navigator.onLine;
    addRow("Network now", online ? "Online" : "Offline", online ? "info" : "ok");
    let swReady = false;
    let swLabel = "Not supported in this browser";
    if ("serviceWorker" in navigator) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration && registration.active) {
          swReady = true;
          swLabel = "Active";
        } else if (registration) {
          swLabel = "Installing — wait a moment";
        } else {
          swLabel = "Not registered yet — open once online";
        }
      } catch (error) {
        swLabel = "Could not read worker status";
      }
    }
    addRow("Service worker", swLabel, swReady ? "ok" : "warn");

    const activeLanguagePack = state.languages.find((language) => language.code === state.settings.language && language.index);
    const packUrl = activeLanguagePack ? `./lang/${activeLanguagePack.code}/${activeLanguagePack.index}` : "";
    const urls = ["./index.html", "./styles.css", "./app.js", "./data/survival-index.json", "./data/index-manifest.json"];
    if (packUrl) urls.push(packUrl);
    const checks = {};
    let cacheName = "";
    let cachedCategories = 0;
    let totalCategories = 0;
    try {
      const keys = "caches" in window ? await caches.keys() : [];
      cacheName = keys.find((key) => key === `${APP_VERSION}-shell`)
        || keys.find((key) => key.startsWith("offline-survival-"))
        || "";
      if (cacheName) {
        const cache = await caches.open(cacheName);
        for (const rel of urls) {
          const url = new URL(rel, window.location.href).href;
          checks[rel] = Boolean(await cache.match(url));
        }
        try {
          const manifestUrl = new URL("./data/index-manifest.json", window.location.href).href;
          let manifest = state.manifest;
          if (!manifest) {
            const cachedManifest = await cache.match(manifestUrl);
            if (cachedManifest) manifest = await cachedManifest.json();
          }
          const categories = manifest && Array.isArray(manifest.categories)
            ? manifest.categories
            : (state.index && Array.isArray(state.index.categories) ? state.index.categories : []);
          totalCategories = categories.length;
          for (const category of categories) {
            const rel = `./data/${category.file || `categories/${category.id}.json`}`;
            const url = new URL(rel, window.location.href).href;
            if (await cache.match(url)) cachedCategories += 1;
          }
        } catch (error) {
          // Manifest may not be cached yet on first install.
        }
      }
    } catch (error) {
      cacheName = "";
    }

    const shellOk = Boolean(checks["./index.html"] && checks["./styles.css"] && checks["./app.js"]);
    const indexOk = Boolean(checks["./data/survival-index.json"] || (packUrl && checks[packUrl]));
    const manifestOk = Boolean(checks["./data/index-manifest.json"]);
    const categoriesOk = totalCategories > 0 && cachedCategories === totalCategories;
    addRow("Cache", cacheName || "No app cache yet", cacheName ? "ok" : "warn");
    addRow("App shell cached", shellOk ? "Yes — HTML, CSS, and JS" : "No", shellOk ? "ok" : "warn");
    addRow("Full index cached", indexOk ? "Yes" : "No", indexOk ? "ok" : "warn");
    addRow("Low-memory files cached", totalCategories ? `${cachedCategories} of ${totalCategories} category files` : "Not cached yet", categoriesOk ? "ok" : "warn");
    addRow("App version", APP_VERSION + (cacheName && cacheName !== `${APP_VERSION}-shell` ? ` · installed cache ${cacheName}` : ""), cacheName === `${APP_VERSION}-shell` ? "ok" : "info");
    if (state.index) {
      addRow("Manuals in library", `${state.index.manual_count || state.manifest?.manual_count || state.index.manuals.length} guides`, "ok");
      addRow("Index reviewed", state.index.updated || "Unknown", "info");
    }
    let storageLabel = "Browser did not report storage use";
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const estimate = await navigator.storage.estimate();
        if (estimate && estimate.usage) {
          storageLabel = `${formatBytes(estimate.usage)} used${estimate.quota ? ` of about ${formatBytes(estimate.quota)}` : ""}`;
        }
      }
    } catch (error) {
      // Storage estimate is optional.
    }
    addRow("Storage used", storageLabel, "info");

    ready = swReady && shellOk && indexOk && (!state.settings.lite || (manifestOk && categoriesOk));
    if (ready) {
      headline = categoriesOk
        ? "Ready offline. The app, full index, and all category files are saved."
        : "Ready offline. The app and full index are saved. Category files are still saving for low-memory mode.";
    } else {
      const missing = [];
      if (!swReady) missing.push("service worker");
      if (!shellOk) missing.push("app shell cache");
      if (!indexOk) missing.push("index cache");
      if (state.settings.lite && !manifestOk) missing.push("manifest cache");
      if (state.settings.lite && !categoriesOk) missing.push("category files");
      headline = `Not ready yet: ${missing.join(", ") || "cache missing"}. Open the app once online, wait a few seconds, then run the check again.`;
    }
  }

  els.offlineStatus.textContent = headline;
  els.offlineStatus.dataset.state = ready ? "ok" : "warn";
  els.offlineResults.innerHTML = "";
  rows.forEach((row) => {
    const line = document.createElement("div");
    line.className = "offline-row";
    const label = document.createElement("span");
    label.textContent = row.label;
    const value = document.createElement("strong");
    value.textContent = row.value;
    value.dataset.state = row.tone;
    line.append(label, value);
    els.offlineResults.appendChild(line);
  });
}


/* ---------- Start here checklist ---------- */

function loadChecklist() {
  try {
    const raw = window.localStorage.getItem(START_STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    state.checklist = normalizeChecklist(saved);
  } catch (error) {
    state.checklist = {};
  }
}

function saveChecklist() {
  try {
    window.localStorage.setItem(START_STORAGE_KEY, JSON.stringify(state.checklist));
  } catch (error) {
    // Progress saving is best-effort and stays on this device only.
  }
}

function renderStartChecklist() {
  if (!els.startStages) return;
  els.startStages.innerHTML = "";
  const fragment = document.createDocumentFragment();
  START_STAGES.forEach((stage) => {
    const card = document.createElement("article");
    card.className = "stage-card";
    const heading = document.createElement("h3");
    const title = document.createElement("span");
    title.textContent = stage.title;
    const count = document.createElement("span");
    count.className = "stage-count";
    count.dataset.stageCount = stage.id;
    heading.append(title, count);
    const list = document.createElement("ul");
    list.className = "check-list";
    stage.tasks.forEach((task) => {
      const item = document.createElement("li");
      item.className = "check-item";
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.dataset.taskId = task.id;
      input.checked = Boolean(state.checklist[task.id]);
      const text = document.createElement("span");
      text.textContent = task.text;
      label.append(input, text);
      const find = document.createElement("button");
      find.type = "button";
      find.className = "find-btn";
      find.dataset.prompt = task.search;
      find.textContent = "Find guide";
      item.append(label, find);
      list.appendChild(item);
    });
    card.append(heading, list);
    fragment.appendChild(card);
  });
  els.startStages.appendChild(fragment);
  updateChecklistProgress();
}

function updateChecklistProgress() {
  let total = 0;
  let done = 0;
  START_STAGES.forEach((stage) => {
    const stageDone = stage.tasks.filter((task) => state.checklist[task.id]).length;
    total += stage.tasks.length;
    done += stageDone;
    const counter = els.startStages.querySelector(`[data-stage-count="${stage.id}"]`);
    if (counter) counter.textContent = `${stageDone}/${stage.tasks.length}`;
  });
  if (els.startProgress) els.startProgress.textContent = `${done} of ${total} practiced`;
}

function printSheet(mode) {
  if (mode === "start" && els.startPanel) els.startPanel.scrollIntoView({ block: "start" });
  document.body.classList.add(`printing-${mode}`);
  const cleanup = () => {
    document.body.classList.remove("printing-start", "printing-guide", "printing-card", "printing-book");
  };
  window.addEventListener("afterprint", cleanup, { once: true });
  window.print();
  window.setTimeout(cleanup, 30000);
}

/* ---------- Banner ---------- */

function showBanner(message, tone) {
  els.bannerText.textContent = message;
  els.banner.dataset.tone = tone || "warn";
  els.banner.hidden = false;
}

function hideBanner() {
  els.banner.hidden = true;
}

/* ---------- Index loading and search ---------- */

async function fetchJson(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function updateIndexLabels() {
  const count = state.index.manual_count || state.manifest?.manual_count || state.index.manuals.length || 0;
  const categoryCount = state.index.categories ? state.index.categories.length : 0;
  const manualLabel = `${count} manual${count === 1 ? "" : "s"}`;
  const categoryLabel = `${categoryCount} categor${categoryCount === 1 ? "y" : "ies"}`;
  els.searchInput.placeholder = "Search manuals…";
  if (state.manifest && !state.singleFile) {
    els.footerStorage.textContent = `${manualLabel} · ${categoryLabel} · low-memory mode`;
  } else if (state.singleFile) {
    els.footerStorage.textContent = `${manualLabel} · ${categoryLabel} · single-file copy`;
  } else {
    els.footerStorage.textContent = `${manualLabel} · ${categoryLabel}`;
  }
  els.indexError.hidden = true;
}

function buildSearchState(manuals, chunks) {
  state.manualById = new Map();
  state.chunksByManual = new Map();
  manuals.forEach((manual) => {
    state.manualById.set(manual.id, manual);
    state.chunksByManual.set(manual.id, []);
  });

  state.searchChunks = chunks.map((chunk, order) => {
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
  state.vocabKeys = new Set();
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
      state.vocabKeys.add(key);
    });
  });
}

function applyFullIndex(data) {
  state.index = data;
  // Leaving low-memory mode (by checkbox, language pack, or backup import)
  // returns to the whole library. Otherwise a category picked inside
  // low-memory mode stays active and hides results.
  const leavingLite = Boolean(state.manifest);
  state.manifest = null;
  state.loadedCategoryId = null;
  if (leavingLite && state.activeCategory !== "all") {
    state.activeCategory = "all";
    if (els.categorySelect) els.categorySelect.value = "all";
  }
  buildSearchState(data.manuals, data.chunks);
  updateIndexLabels();
  renderCategoryFilter();
  runSearch();
}

function applyManifest(manifest) {
  state.index = { ...manifest, manuals: [], chunks: [] };
  state.manifest = manifest;
  state.loadedCategoryId = null;
  buildSearchState([], []);
  updateIndexLabels();
  renderCategoryFilter();
}

async function loadCategory(categoryId, options) {
  const opts = options || {};
  if (!state.manifest) return false;
  const category = state.index.categories.find((item) => item.id === categoryId || item.folder === categoryId);
  if (!category) return false;
  try {
    const data = await fetchJson(`./data/${category.file || `categories/${category.id}.json`}`);
    if (!data || !Array.isArray(data.manuals) || !Array.isArray(data.chunks)) {
      throw new Error("Category file has an unexpected format");
    }
    state.loadedCategoryId = category.id;
    state.index.manuals = data.manuals;
    state.index.chunks = data.chunks;
    buildSearchState(data.manuals, data.chunks);
    els.footerStorage.textContent = `Low-memory mode · ${category.name}: ${data.manuals.length} manual${data.manuals.length === 1 ? "" : "s"} loaded`;
    els.indexError.hidden = true;
    state.activeCategory = category.id;
    if (opts.select !== false) {
      if (els.categorySelect) els.categorySelect.value = category.id;
      renderCategoryFilter();
    }
    if (!opts.silent) runSearch();
    return true;
  } catch (error) {
    showBanner("Could not load that category. Open the app once online to cache it, then try again.", "error");
    return false;
  }
}

async function selectCategory(categoryId) {
  state.activeCategory = categoryId;
  if (els.categorySelect) els.categorySelect.value = categoryId;
  if (state.manifest) {
    if (categoryId === "all") {
      state.loadedCategoryId = null;
      state.index.manuals = [];
      state.index.chunks = [];
      buildSearchState([], []);
      renderCategoryFilter();
      updateIndexLabels();
      runSearch();
    } else {
      await loadCategory(categoryId);
    }
  } else {
    runSearch();
  }
}

async function loadIndex() {
  try {
    if (window.__OSB_INLINE_INDEX__) {
      state.singleFile = true;
      const data = window.__OSB_INLINE_INDEX__;
      if (!data || !Array.isArray(data.manuals) || !Array.isArray(data.chunks)) {
        throw new Error("Inline index has an unexpected format");
      }
      state.settings.lite = false;
      applyFullIndex(data);
      applySettings();
      return;
    }
    state.singleFile = false;
    const activeLanguagePack = state.languages.find((language) => language.code === state.settings.language && language.index);
    if (activeLanguagePack) {
      try {
        const data = await fetchJson(`./lang/${activeLanguagePack.code}/${activeLanguagePack.index}`);
        if (!data || !Array.isArray(data.manuals) || !Array.isArray(data.chunks)) {
          throw new Error("Language pack has an unexpected format");
        }
        state.settings.lite = false;
        applyFullIndex(data);
        applySettings();
        return;
      } catch (error) {
        showBanner(`Could not load the ${activeLanguagePack.name} pack. Using English guides.`, "warn");
        state.settings.language = "en";
        saveSettings();
        applySettings();
      }
    }
    if (state.settings.lite) {
      const manifest = await fetchJson("./data/index-manifest.json");
      if (!manifest || !Array.isArray(manifest.categories)) {
        throw new Error("index-manifest.json has an unexpected format");
      }
      applyManifest(manifest);
      if (state.activeCategory !== "all" && state.index.categories.some((category) => category.id === state.activeCategory)) {
        await loadCategory(state.activeCategory);
      } else {
        state.activeCategory = "all";
        if (els.categorySelect) els.categorySelect.value = "all";
        runSearch();
      }
      return;
    }
    const data = await fetchJson("./data/survival-index.json");
    if (!data || !Array.isArray(data.manuals) || !Array.isArray(data.chunks)) {
      throw new Error("survival-index.json has an unexpected format");
    }
    applyFullIndex(data);
  } catch (error) {
    showIndexError(error);
  }
}

function showIndexError() {
  els.searchResults.innerHTML = "";
  els.searchResults.classList.remove("results-lite");
  els.searchEmpty.hidden = true;
  els.indexError.hidden = false;
  els.indexError.textContent = "Could not load the survival manuals. Refresh the page and try again.";
  els.searchMeta.hidden = false;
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

function renderLitePicker() {
  els.searchEmpty.hidden = true;
  els.indexError.hidden = true;
  els.searchMeta.hidden = false;
  els.searchMeta.textContent = state.query.trim()
    ? "Low-memory mode: choose a category to search inside it."
    : "Low-memory mode: choose a category to load its guides.";
  els.searchResults.innerHTML = "";
  els.searchResults.classList.add("results-lite");
  const intro = document.createElement("p");
  intro.className = "lite-intro";
  intro.textContent = `Only one category loads at a time to save memory. Turn off low-memory mode in Display & data to search all ${state.index.manual_count || ""} manuals at once.`;
  const wrap = document.createElement("div");
  wrap.className = "lite-categories";
  state.index.categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "result-card lite-category";
    button.dataset.categoryId = category.id;
    const title = document.createElement("span");
    title.className = "result-title";
    title.textContent = `${category.name} (${category.guide_count})`;
    const description = document.createElement("span");
    description.className = "result-snippet";
    description.textContent = category.description || "Open this category to load its guides.";
    button.append(title, description);
    wrap.appendChild(button);
  });
  els.searchResults.append(intro, wrap);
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
  let fuzzyScore = 0;
  let relatedScore = 0;
  let originalHits = 0;
  let matchedOriginals = 0;
  let matchedIntents = 0;
  let matchedFuzzy = 0;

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
    } else if (entry.kind === "fuzzy") {
      // Corrected misspellings help, but rank below the exact words typed.
      fuzzyScore += Math.min(value, 18) * 0.65;
      matchedFuzzy += 1;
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
  if (matchedFuzzy) fuzzyScore += matchedFuzzy * 1.0;

  let phraseBonus = 0;
  if (queryInfo.phraseRegex) {
    if (queryInfo.phraseRegex.test(chunk._titleLower)) phraseBonus += 8;
    if (queryInfo.phraseRegex.test(chunk._sectionLower)) phraseBonus += 4;
    if (queryInfo.phraseRegex.test(chunk._textLower)) phraseBonus += 6;
  }

  const core = exactScore + intentScore + fuzzyScore;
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
  let personalNote = "";
  if (state.personal.bookmarks[manual.id]) personalNote += " · ★ Bookmarked";
  if (state.personal.practiced[manual.id]) personalNote += ` · Practiced ${state.personal.practiced[manual.id]}`;
  if (state.personal.notes[manual.id]) personalNote += " · Has notes";
  if (opts.chunk) {
    const updated = manual.updated ? ` · reviewed ${manual.updated}` : "";
    foot.textContent = `Tap to read the full manual${updated}${personalNote}`;
  } else {
    const warnings = manual.warnings && manual.warnings.length ? `${manual.warnings.length} danger sign${manual.warnings.length === 1 ? "" : "s"}` : "No listed danger signs";
    const updated = manual.updated ? ` · reviewed ${manual.updated}` : "";
    foot.textContent = `${manual.chunk_count || 1} section${manual.chunk_count === 1 ? "" : "s"} · ${warnings}${updated}${personalNote}`;
  }
  card.appendChild(foot);
  return card;
}

function manualPassesFilters(manual) {
  if (!manual) return false;
  if (state.activeCategory !== "all" && manual.category !== state.activeCategory) return false;
  if (state.activeConfidence !== "all" && manual.confidence !== state.activeConfidence) return false;
  return true;
}

function chunkPassesSection(chunk) {
  if (state.activeSection === "all") return true;
  return normalizeText(chunk.section || "").includes(state.activeSection);
}

function manualPassesSection(manualId) {
  if (state.activeSection === "all") return true;
  const chunks = state.chunksByManual.get(manualId) || [];
  return chunks.some((chunk) => normalizeText(chunk.section || "").includes(state.activeSection));
}

function currentFilterLabel() {
  const parts = [];
  const activeCategory = state.activeCategory === "all"
    ? null
    : state.index.categories.find((category) => category.id === state.activeCategory);
  if (activeCategory) parts.push(`in ${activeCategory.name}`);
  else if (state.manifest) parts.push("in this category");
  if (state.activeConfidence !== "all") parts.push(`${state.activeConfidence} confidence`);
  if (state.activeSection !== "all") parts.push(`section: ${state.activeSection}`);
  return parts.length ? ` (${parts.join(", ")})` : "";
}

function suggestManualIds(queryInfo, limit) {
  const tokens = queryInfo.tokens || [];
  if (!tokens.length || !state.index || !state.index.manuals.length) return [];
  const ranked = [];
  state.index.manuals.forEach((manual) => {
    if (state.activeCategory !== "all" && manual.category !== state.activeCategory) return;
    if (state.activeConfidence !== "all" && manual.confidence !== state.activeConfidence) return;
    const title = normalizeText(manual.title || "");
    const category = normalizeText(manual.category_name || "");
    const hay = `${title} ${category}`;
    const words = hay.split(/\s+/);
    let score = 0;
    tokens.forEach((token) => {
      if (token.length < 3) return;
      if (hay.includes(token)) {
        score += 5;
        return;
      }
      const fuzzyLimit = token.length >= 7 ? 2 : 1;
      if (words.some((word) => word.length >= 4 && levenshteinWithin(token, word, fuzzyLimit))) {
        score += 3;
        return;
      }
      if (token.length >= 5) {
        const prefix = token.slice(0, Math.max(4, Math.floor(token.length * 0.65)));
        if (words.some((word) => word.startsWith(prefix))) score += 1;
      }
    });
    if (score > 0) ranked.push({ manual, score });
  });
  ranked.sort((a, b) => (b.score - a.score) || a.manual.title.localeCompare(b.manual.title));
  return ranked.slice(0, limit).map((item) => item.manual);
}

function renderNoMatch(query, queryInfo, filterLabel) {
  els.searchEmpty.hidden = false;
  els.searchEmpty.innerHTML = "";
  const main = document.createElement("p");
  main.textContent = `No manual sections matched “${query}”${filterLabel}.`;
  els.searchEmpty.appendChild(main);
  const suggestions = suggestManualIds(queryInfo, 5);
  if (suggestions.length) {
    const heading = document.createElement("p");
    heading.className = "empty-heading";
    heading.textContent = "Nearest topics:";
    els.searchEmpty.appendChild(heading);
    const list = document.createElement("div");
    list.className = "empty-suggestions";
    suggestions.forEach((manual) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quick-btn";
      button.dataset.manualId = manual.id;
      button.textContent = manual.title;
      list.appendChild(button);
    });
    els.searchEmpty.appendChild(list);
  }
  const hint = document.createElement("p");
  hint.className = "empty-hint";
  hint.textContent = "Try fewer or simpler words, check the spelling, or clear a filter.";
  els.searchEmpty.appendChild(hint);
  const actions = document.createElement("div");
  actions.className = "empty-actions";
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "action-btn secondary small";
  clear.dataset.clearFilters = "true";
  clear.textContent = "Clear filters";
  const browse = document.createElement("button");
  browse.type = "button";
  browse.className = "action-btn secondary small";
  browse.dataset.openBrowse = "true";
  browse.textContent = "Browse all guides";
  actions.append(clear, browse);
  els.searchEmpty.appendChild(actions);
}

function updateFiltersToggle() {
  if (!els.filtersToggle) return;
  const count = (state.activeCategory !== "all" ? 1 : 0)
    + (state.activeConfidence !== "all" ? 1 : 0)
    + (state.activeSection !== "all" ? 1 : 0);
  if (els.filtersCount) {
    els.filtersCount.textContent = String(count);
    els.filtersCount.hidden = count === 0;
  }
  els.filtersToggle.classList.toggle("has-filters", count > 0);
  els.filtersToggle.setAttribute("aria-label", count ? `Filters, ${count} active` : "Filters");
}

function hideActiveFilters() {
  updateFiltersToggle();
  if (!els.activeFilters || els.activeFilters.dataset.signature === "hidden") return;
  els.activeFilters.hidden = true;
  els.activeFilters.innerHTML = "";
  els.activeFilters.dataset.signature = "hidden";
}

function renderActiveFilters() {
  if (!els.activeFilters) return;
  updateFiltersToggle();
  const parts = [];
  const activeCategory = state.activeCategory === "all"
    ? null
    : state.index.categories.find((category) => category.id === state.activeCategory);
  if (activeCategory) parts.push(`category: ${activeCategory.name}`);
  if (state.activeConfidence !== "all") parts.push(`confidence: ${state.activeConfidence}`);
  if (state.activeSection !== "all") parts.push(`section: ${state.activeSection}`);
  if (!parts.length) {
    hideActiveFilters();
    return;
  }
  const clearable = state.activeConfidence !== "all" || state.activeSection !== "all" || (!state.settings.lite && state.activeCategory !== "all");
  const signature = `${parts.join("|")}|${state.settings.lite ? "lite" : "full"}|${clearable ? "clear" : "locked"}`;
  if (els.activeFilters.dataset.signature === signature) return;
  els.activeFilters.innerHTML = "";
  const text = document.createElement("span");
  text.className = "active-filters-text";
  text.textContent = `Filter on: ${parts.join(" · ")}`;
  els.activeFilters.appendChild(text);
  if (clearable) {
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "link-btn active-filters-clear";
    clear.dataset.clearFilters = "true";
    clear.textContent = state.settings.lite ? "Clear other filters" : "Show all manuals";
    els.activeFilters.appendChild(clear);
  }
  els.activeFilters.hidden = false;
  els.activeFilters.dataset.signature = signature;
}

function runSearch() {
  if (!state.index) return;
  if (state.manifest && !state.loadedCategoryId) {
    hideActiveFilters();
    renderLitePicker();
    return;
  }
  const query = state.query.trim();
  const queryInfo = buildQueryInfo(query);
  const tokens = queryInfo.tokens;
  let scored = [];

  if (query && tokens.length) {
    const hits = [];
    const coreHits = [];
    for (const chunk of state.searchChunks) {
      if (state.activeCategory !== "all" && chunk.category !== state.activeCategory) continue;
      if (chunk._manual && !manualPassesFilters(chunk._manual)) continue;
      if (!chunkPassesSection(chunk)) continue;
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
    // A curated guide pin puts the best matching section of that guide first.
    // Other results keep their normal score order below it.
    if (queryInfo.pinGuides.length) {
      const pinned = [];
      queryInfo.pinGuides.forEach((guideId) => {
        let best = null;
        for (const hit of hits) {
          if (hit.chunk.manual_id !== guideId) continue;
          if (!best || hit.value > best.value) best = hit;
        }
        if (best && !pinned.includes(best)) pinned.push(best);
      });
      if (pinned.length) scored = pinned.concat(scored.filter((item) => !pinned.includes(item)));
    }
  }
  renderActiveFilters();
  els.searchResults.innerHTML = "";
  els.searchResults.classList.remove("results-lite");
  els.indexError.hidden = true;
  els.searchMeta.hidden = false;

  if (!query) {
    const hasActiveFilters = state.activeCategory !== "all"
      || state.activeConfidence !== "all"
      || state.activeSection !== "all";
    if (!hasActiveFilters && !state.manifest) {
      renderIdleBrowse();
      return;
    }
    renderBrowseResults();
    return;
  }

  if (!tokens.length) {
    els.searchEmpty.hidden = false;
    els.searchEmpty.textContent = "Type a word to search the manuals, such as bleeding, bleach, fire, seeds, toothache, or CPR.";
    els.searchMeta.textContent = "No searchable words in the question.";
    return;
  }

  const categoryLabel = currentFilterLabel();
  const display = scored.slice(0, 50);
  const total = scored.length;

  els.searchMeta.textContent = total
    ? `${total} match${total === 1 ? "" : "es"} for “${query}”${categoryLabel}${total > display.length ? ` · top ${display.length}` : ""}`
    : `No matches for “${query}”${categoryLabel}`;

  if (!total) {
    renderNoMatch(query, queryInfo, categoryLabel);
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

function renderIdleBrowse() {
  els.searchEmpty.hidden = true;
  els.indexError.hidden = true;
  els.searchMeta.hidden = true;
  els.searchMeta.textContent = "";
  const manualCount = state.index.manual_count || state.index.manuals.length;
  const categoryCount = state.index.categories.length;
  const card = document.createElement("button");
  card.type = "button";
  card.className = "browse-cta";
  card.dataset.openBrowse = "true";
  const eyebrow = document.createElement("span");
  eyebrow.className = "browse-cta-eyebrow";
  eyebrow.textContent = "Full library";
  const title = document.createElement("span");
  title.className = "browse-cta-title";
  title.textContent = `Browse all ${manualCount} guides`;
  const note = document.createElement("span");
  note.className = "browse-cta-note";
  note.textContent = `${categoryCount} categories · A–Z or by category · saved bookmarks and notes`;
  const action = document.createElement("span");
  action.className = "browse-cta-action";
  action.textContent = "Open library →";
  card.append(eyebrow, title, note, action);
  els.searchResults.appendChild(card);
}

function renderBrowseResults() {
  els.searchEmpty.hidden = true;
  if (state.manifest && !state.loadedCategoryId) {
    renderLitePicker();
    return;
  }
  els.searchMeta.hidden = false;
  const manuals = state.index.manuals.filter((manual) => manualPassesFilters(manual) && manualPassesSection(manual.id));
  const labelParts = [];
  const activeCategory = state.activeCategory === "all"
    ? null
    : state.index.categories.find((category) => category.id === state.activeCategory);
  labelParts.push(activeCategory ? activeCategory.name : "all categories");
  if (state.activeConfidence !== "all") labelParts.push(`${state.activeConfidence} confidence`);
  if (state.activeSection !== "all") labelParts.push(`section: ${state.activeSection}`);
  const label = labelParts.join(", ");
  els.searchMeta.textContent = `${manuals.length} manual${manuals.length === 1 ? "" : "s"} in ${label} · tap a manual to read it`;

  if (!manuals.length) {
    els.searchEmpty.hidden = false;
    els.searchEmpty.innerHTML = "";
    const main = document.createElement("p");
    main.textContent = "No manuals match these filters.";
    const actions = document.createElement("div");
    actions.className = "empty-actions";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "action-btn secondary small";
    clear.dataset.clearFilters = "true";
    clear.textContent = "Clear filters";
    actions.appendChild(clear);
    els.searchEmpty.append(main, actions);
    return;
  }

  const fragment = document.createDocumentFragment();
  manuals.forEach((manual) => {
    fragment.appendChild(makeResultCard(manual));
  });
  els.searchResults.appendChild(fragment);
}

/* ---------- Manual reader ---------- */

function guideIdFromHref(href) {
  const clean = String(href || "").split("#")[0];
  if (!/\.(md|txt)$/i.test(clean)) return "";
  const id = clean
    .replace(/^\.\.\//, "")
    .replace(/^\.\//, "")
    .replace(/^\/+/, "")
    .replace(/^knowledge-base\//, "")
    .replace(/\.(md|txt)$/i, "");
  return /^[A-Za-z0-9_./-]+$/.test(id) ? id : "";
}

function renderInlineMarkdown(text) {
  let html = escapeHtml(text);
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, href) => {
    const guideId = guideIdFromHref(href);
    if (guideId) return `<a href="#" class="guide-link" data-guide-id="${guideId}">${label}</a>`;
    if (/^https?:\/\//i.test(href)) return `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    return match;
  });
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
  let inCode = false;
  let codeLines = [];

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
    if (inCode) {
      if (/^```/.test(trimmed)) {
        out.push(`<pre class="code-block"><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
        inCode = false;
        codeLines = [];
      } else {
        codeLines.push(rawLine);
      }
      continue;
    }
    if (/^```/.test(trimmed)) {
      flushParagraph();
      flushList();
      flushTable();
      inCode = true;
      codeLines = [];
      continue;
    }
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
      let itemText = unorderedMatch[1];
      if (/^\[ \]\s+/.test(itemText)) itemText = `☐ ${itemText.replace(/^\[ \]\s+/, "")}`;
      else if (/^\[[xX]\]\s+/.test(itemText)) itemText = `☑ ${itemText.replace(/^\[[xX]\]\s+/, "")}`;
      listItems.push(itemText);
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

  if (inCode) {
    out.push(`<pre class="code-block"><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
  }
  flushParagraph();
  flushList();
  flushTable();
  return out.join("\n");
}

function updateManualPersonalUi(manualId) {
  const id = manualId || state.currentManualId;
  if (!id) return;
  const bookmarked = Boolean(state.personal.bookmarks[id]);
  els.manualModalBookmark.setAttribute("aria-pressed", String(bookmarked));
  els.manualModalBookmark.textContent = bookmarked ? "★ Bookmarked" : "Bookmark";
  const practiced = state.personal.practiced[id];
  els.manualModalPracticed.setAttribute("aria-pressed", String(Boolean(practiced)));
  els.manualModalPracticed.textContent = practiced ? `Practiced ${practiced}` : "Mark practiced";
  const note = state.personal.notes[id] || "";
  els.manualModalNotes.value = note;
  if (els.manualNotesWrap) els.manualNotesWrap.open = Boolean(note.trim());
  els.manualNotesStatus.textContent = "Notes stay on this device. Use Display & data to export a backup.";
}

function buildManualToc(headings) {
  els.manualModalToc.innerHTML = "";
  if (!headings.length) {
    els.manualModalToc.hidden = true;
    return;
  }
  const label = document.createElement("span");
  label.className = "toc-label";
  label.textContent = "Sections:";
  els.manualModalToc.appendChild(label);
  headings.forEach((heading, index) => {
    const id = `guide-section-${index}`;
    heading.id = id;
    const link = document.createElement("a");
    link.href = `#${id}`;
    link.className = "toc-link";
    link.textContent = heading.textContent;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      heading.scrollIntoView({ behavior: "smooth", block: "start" });
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    });
    els.manualModalToc.appendChild(link);
  });
  els.manualModalToc.hidden = false;
}

async function openManual(manualId, options) {
  const opts = options || {};
  if (!manualId) return;
  if (!state.manualById.has(manualId)) {
    if (state.manifest && manualId.includes("/")) {
      const categoryId = manualId.split("/")[0];
      const loaded = await loadCategory(categoryId, { silent: true });
      if (!loaded || !state.manualById.has(manualId)) return;
    } else {
      return;
    }
  }
  const manual = state.manualById.get(manualId);
  if (!manual) return;
  state.currentManualId = manualId;
  if (!state.modalStack || !state.modalStack.length) state.lastFocused = document.activeElement;
  els.manualModalCategory.textContent = manual.category_name || manual.category;
  els.manualModalTitle.textContent = manual.title;

  const metaParts = [];
  if (manual.updated) metaParts.push(`Reviewed ${manual.updated}`);
  if (manual.confidence) metaParts.push(`Confidence: ${manual.confidence}`);
  if (manual.sources && manual.sources.length) metaParts.push(`${manual.sources.length} source${manual.sources.length === 1 ? "" : "s"}`);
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
  const headings = Array.from(els.manualModalContent.querySelectorAll("h2"));
  buildManualToc(headings);
  updateManualPersonalUi(manualId);
  openModal(els.manualModal, { keepFocus: Boolean(opts.keepFocus) });
  document.title = `${manual.title} — Offline Survival Brain`;
  const panel = els.manualModal.querySelector(".modal-panel");
  if (panel) panel.scrollTop = 0;
  els.manualModalClose.focus();
}

function closeManual() {
  if (els.manualModal.hidden) return;
  state.currentManualId = null;
  closeModal(els.manualModal);
  if (document.activeElement === document.body) els.searchInput.focus();
}

function toggleBookmark() {
  const id = state.currentManualId;
  if (!id) return;
  if (state.personal.bookmarks[id]) delete state.personal.bookmarks[id];
  else state.personal.bookmarks[id] = true;
  savePersonal();
  updateManualPersonalUi(id);
  announce(state.personal.bookmarks[id] ? "Guide bookmarked." : "Bookmark removed.");
}

function togglePracticed() {
  const id = state.currentManualId;
  if (!id) return;
  if (state.personal.practiced[id]) delete state.personal.practiced[id];
  else state.personal.practiced[id] = todayIso();
  savePersonal();
  updateManualPersonalUi(id);
  announce(state.personal.practiced[id] ? "Guide marked as practiced today." : "Practice date removed.");
}

function saveManualNote(value) {
  const id = state.currentManualId;
  if (!id) return;
  const text = String(value || "").slice(0, 20000);
  if (text.trim()) state.personal.notes[id] = text;
  else delete state.personal.notes[id];
  savePersonal();
  els.manualNotesStatus.textContent = text.trim() ? "Saved in this browser." : "Note cleared.";
}

/* ---------- Pocket cards and print sheets ---------- */

function getSectionBlocks(markdown) {
  const map = new Map();
  let current = null;
  String(markdown || "").split(/\r?\n/).forEach((line) => {
    const match = line.match(/^##\s+(.+?)\s*$/);
    if (match) {
      current = normalizeText(match[1]);
      if (!map.has(current)) map.set(current, []);
      return;
    }
    if (current) map.get(current).push(line);
  });
  return map;
}

function takeListItems(lines, maxItems) {
  const items = [];
  let current = null;
  const push = () => {
    if (current !== null) {
      const cleaned = current.trim();
      if (cleaned) items.push(cleaned);
      current = null;
    }
  };
  for (const line of lines) {
    const stripped = line.trim();
    if (!stripped) {
      push();
      if (items.length >= maxItems) break;
      continue;
    }
    const match = stripped.match(/^(?:[-*]|\d+[.)])\s+(.+)$/);
    if (match) {
      push();
      if (items.length >= maxItems) break;
      current = match[1];
      continue;
    }
    if (current !== null && /^\s+/.test(line)) {
      current += ` ${stripped}`;
    } else if (current !== null) {
      push();
      if (items.length >= maxItems) break;
    }
  }
  push();
  return items.slice(0, maxItems);
}

function buildPocketCardHtml(manual, chunks) {
  const markdown = chunks.map((chunk) => chunk.text).join("\n\n");
  const sections = getSectionBlocks(markdown);
  const danger = takeListItems(sections.get("danger signs") || [], 3);
  const doNow = takeListItems(sections.get("do this now") || [], 4);
  const dont = takeListItems(sections.get("do not") || [], 2);
  const limits = takeListItems(sections.get("limits") || [], 1);
  const block = (title, items) => (items.length
    ? `<section class="pc-section"><h2>${escapeHtml(title)}</h2><ul>${items.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join("")}</ul></section>`
    : "");
  const meta = [
    manual.category_name || manual.category,
    manual.updated ? `Reviewed ${manual.updated}` : "",
    manual.confidence ? `Confidence: ${manual.confidence}` : ""
  ].filter(Boolean).join(" · ");
  return `<article class="pocket-card"><p class="pc-brand">Offline Survival Brain · Pocket card</p><h1>${escapeHtml(manual.title)}</h1><p class="pc-meta">${escapeHtml(meta)}</p><div class="pc-body">${block("Danger signs", danger)}${block("Do this now", doNow)}${block("Do not", dont)}${block("Limits", limits)}</div><p class="pc-foot">Educational backup only. Assume no outside help is coming. Read the full guide for limits.</p></article>`;
}

function printPocketCard() {
  const id = state.currentManualId;
  const manual = id ? state.manualById.get(id) : null;
  if (!manual) return;
  const chunks = state.chunksByManual.get(id) || [];
  els.printCard.innerHTML = buildPocketCardHtml(manual, chunks);
  printSheet("card");
}

async function getFullIndex() {
  if (window.__OSB_INLINE_INDEX__) return window.__OSB_INLINE_INDEX__;
  if (!state.manifest) return state.index;
  const data = await fetchJson("./data/survival-index.json");
  if (!data || !Array.isArray(data.manuals) || !Array.isArray(data.chunks)) {
    throw new Error("Full index has an unexpected format");
  }
  return data;
}

function groupChunksByManual(index) {
  const map = new Map();
  index.chunks.forEach((chunk) => {
    if (!map.has(chunk.manual_id)) map.set(chunk.manual_id, []);
    map.get(chunk.manual_id).push(chunk);
  });
  return map;
}

async function printIndex(categoryId) {
  try {
    const index = await getFullIndex();
    const categories = categoryId
      ? index.categories.filter((category) => category.id === categoryId || category.folder === categoryId)
      : index.categories;
    const parts = [`<div class="print-title"><h1>Offline Survival Brain — Field Index</h1><p>${index.manual_count} guides in ${index.categories.length} categories. Index reviewed ${escapeHtml(index.updated || "")}.</p><p>Educational backup only. Assume no outside help is coming. No AI, no accounts, no network. Turn on page numbers in your browser print box.</p></div>`];
    categories.forEach((category) => {
      const manuals = index.manuals.filter((manual) => manual.category === category.folder || manual.category === category.id);
      parts.push(`<section class="print-index-category"><h2>${escapeHtml(category.name)} <span>(${manuals.length} guides)</span></h2>${category.description ? `<p>${escapeHtml(category.description)}</p>` : ""}<ol>${manuals.map((manual) => `<li>${escapeHtml(manual.title)}</li>`).join("")}</ol></section>`);
    });
    els.printBook.innerHTML = parts.join("");
    printSheet("book");
  } catch (error) {
    showBanner("Could not load the full index for printing. Open the app once online, then try again.", "error");
  }
}

async function printBlankForms() {
  try {
    const index = await getFullIndex();
    const chunksByManual = groupChunksByManual(index);
    const ids = ["00-thriving-roadmap/02-household-plan-template", "23-governance-finance/07-community-forms-templates"];
    const guides = ids.map((id) => index.manuals.find((manual) => manual.id === id)).filter(Boolean);
    if (!guides.length) {
      showBanner("Blank form guides were not found in this index.", "warn");
      return;
    }
    const parts = [`<div class="print-title"><h1>Offline Survival Brain — Blank Forms</h1><p>Household plan and community forms. Print and fill in by hand. Assume no outside help is coming.</p></div>`];
    guides.forEach((manual, position) => {
      const text = (chunksByManual.get(manual.id) || []).map((chunk) => chunk.text).join("\n\n");
      parts.push(`<article class="print-guide print-form-guide"><p class="print-guide-head">Blank forms ${position + 1} of ${guides.length} · ${escapeHtml(manual.category_name || manual.category)}</p><h1>${escapeHtml(manual.title)}</h1><p class="print-meta">Reviewed ${escapeHtml(manual.updated || "")}${manual.confidence ? ` · Confidence: ${escapeHtml(manual.confidence)}` : ""}</p>${renderMarkdown(text)}</article>`);
    });
    els.printBook.innerHTML = parts.join("");
    printSheet("book");
  } catch (error) {
    showBanner("Could not load the blank forms for printing. Open the app once online, then try again.", "error");
  }
}

async function printFullBook() {
  try {
    const index = await getFullIndex();
    const chunksByManual = groupChunksByManual(index);
    const toc = index.manuals.map((manual, position) => `<li value="${position + 1}">${escapeHtml(manual.title)} <span>— ${escapeHtml(manual.category_name || manual.category)}</span></li>`).join("");
    const parts = [`<div class="print-title"><h1>Offline Survival Brain — Full Field Book</h1><p>${index.manual_count} guides in ${index.categories.length} categories. Index reviewed ${escapeHtml(index.updated || "")}.</p><p>Educational backup only. Assume no outside help is coming. No AI, no accounts, no network.</p><p>Guide numbers are printed on every guide. Turn on page numbers in your browser print box.</p></div><section class="print-toc"><h2>Contents</h2><ol>${toc}</ol></section>`];
    index.manuals.forEach((manual, position) => {
      const text = (chunksByManual.get(manual.id) || []).map((chunk) => chunk.text).join("\n\n");
      const sources = Array.isArray(manual.sources) && manual.sources.length
        ? `<p class="print-sources"><strong>Sources:</strong> ${manual.sources.map((source) => escapeHtml(source)).join("; ")}</p>`
        : "";
      parts.push(`<article class="print-guide"><p class="print-guide-head">Guide ${position + 1} of ${index.manuals.length} · ${escapeHtml(manual.category_name || manual.category)}</p><h1>${escapeHtml(manual.title)}</h1><p class="print-meta">Reviewed ${escapeHtml(manual.updated || "")}${manual.confidence ? ` · Confidence: ${escapeHtml(manual.confidence)}` : ""}</p>${renderMarkdown(text)}${sources}</article>`);
    });
    els.printBook.innerHTML = parts.join("");
    printSheet("book");
  } catch (error) {
    showBanner("Could not load the full book for printing. Open the app once online, then try again.", "error");
  }
}

/* ---------- Browse all ---------- */

function openBrowse(tab) {
  if (tab) state.browseTab = tab;
  renderBrowse();
  openModal(els.browseModal);
  els.browseClose.focus();
}

function renderBrowse() {
  if (!els.browseContent || !state.index) return;
  els.browseTabs.forEach((tab) => {
    const selected = tab.dataset.browseTab === state.browseTab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  els.browseContent.innerHTML = "";
  const filter = normalizeText(state.browseFilter);
  const matches = (value) => !filter || normalizeText(value).includes(filter);

  if (state.browseTab === "az") {
    if (state.manifest && !state.loadedCategoryId) {
      const note = document.createElement("p");
      note.className = "browse-note";
      note.textContent = "Low-memory mode: choose a category to load its guides, or open By category. Turn off low-memory mode in Display & data to list all guides at once.";
      els.browseContent.appendChild(note);
      const list = document.createElement("div");
      list.className = "browse-list";
      state.index.categories.filter((category) => matches(`${category.name} ${category.description || ""}`)).forEach((category) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "browse-item";
        button.dataset.loadCategory = category.id;
        const title = document.createElement("span");
        title.className = "browse-item-title";
        title.textContent = category.name;
        const meta = document.createElement("span");
        meta.className = "browse-item-meta";
        meta.textContent = `${category.guide_count} guides · ${category.description || "Open this category"}`;
        button.append(title, meta);
        list.appendChild(button);
      });
      els.browseContent.appendChild(list);
      return;
    }
    const manuals = state.index.manuals.slice()
      .sort((a, b) => a.title.localeCompare(b.title))
      .filter((manual) => matches(`${manual.title} ${manual.category_name || ""} ${manual.category}`));
    const note = document.createElement("p");
    note.className = "browse-note";
    const loadedName = state.manifest
      ? (state.index.categories.find((category) => category.id === state.loadedCategoryId) || {}).name || "this category"
      : `${state.index.categories.length} categories`;
    note.textContent = `${manuals.length} manual${manuals.length === 1 ? "" : "s"} in ${loadedName} · sorted A–Z`;
    els.browseContent.appendChild(note);
    if (!manuals.length) {
      const empty = document.createElement("p");
      empty.className = "browse-note";
      empty.textContent = "No manuals match your filter.";
      els.browseContent.appendChild(empty);
      return;
    }
    const list = document.createElement("div");
    list.className = "browse-list";
    manuals.forEach((manual) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "browse-item";
      button.dataset.manualId = manual.id;
      const title = document.createElement("span");
      title.className = "browse-item-title";
      title.textContent = manual.title;
      const meta = document.createElement("span");
      meta.className = "browse-item-meta";
      const bits = [manual.category_name || manual.category];
      if (manual.updated) bits.push(`reviewed ${manual.updated}`);
      if (manual.confidence) bits.push(`${manual.confidence} confidence`);
      if (state.personal.bookmarks[manual.id]) bits.push("★ bookmarked");
      if (state.personal.practiced[manual.id]) bits.push(`practiced ${state.personal.practiced[manual.id]}`);
      if (state.personal.notes[manual.id]) bits.push("has notes");
      meta.textContent = bits.join(" · ");
      button.append(title, meta);
      list.appendChild(button);
    });
    els.browseContent.appendChild(list);
    return;
  }

  if (state.browseTab === "category") {
    const categories = state.index.categories.filter((category) => matches(`${category.name} ${category.description || ""}`));
    const note = document.createElement("p");
    note.className = "browse-note";
    note.textContent = `${categories.length} categories. Open a category to see its guides in the search panel, or print its index.`;
    els.browseContent.appendChild(note);
    const list = document.createElement("div");
    list.className = "browse-list";
    categories.forEach((category) => {
      const article = document.createElement("article");
      article.className = "browse-cat";
      const heading = document.createElement("h3");
      heading.textContent = `${category.name} (${category.guide_count})`;
      const description = document.createElement("p");
      description.textContent = category.description || "No description yet.";
      const actions = document.createElement("div");
      actions.className = "browse-cat-actions";
      const show = document.createElement("button");
      show.type = "button";
      show.className = "action-btn small";
      show.dataset.loadCategory = category.id;
      show.textContent = state.manifest && state.loadedCategoryId === category.id ? "Open guides" : (state.manifest ? "Load guides" : "Show guides");
      const print = document.createElement("button");
      print.type = "button";
      print.className = "action-btn secondary small";
      print.dataset.printCategory = category.id;
      print.textContent = "Print list";
      actions.append(show, print);
      article.append(heading, description, actions);
      list.appendChild(article);
    });
    els.browseContent.appendChild(list);
    return;
  }

  // My shelf: bookmarks, practiced dates, and notes stored in this browser.
  const note = document.createElement("p");
  note.className = "browse-note";
  note.textContent = "Saved in this browser only. Open any guide to add a bookmark, a practiced date, or notes.";
  const sections = [];
  const addSection = (title, ids, subtext) => {
    const visible = ids.filter((id) => matches(`${getManualTitle(id)} ${id} ${subtext ? subtext(id) : ""}`));
    if (!visible.length) return;
    const section = document.createElement("section");
    section.className = "shelf-section";
    const heading = document.createElement("h3");
    heading.textContent = title;
    section.appendChild(heading);
    const list = document.createElement("div");
    list.className = "browse-list";
    visible.forEach((id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "browse-item";
      button.dataset.openGuide = id;
      const name = document.createElement("span");
      name.className = "browse-item-title";
      name.textContent = getManualTitle(id);
      const meta = document.createElement("span");
      meta.className = "browse-item-meta";
      meta.textContent = subtext ? subtext(id) : "Tap to open";
      button.append(name, meta);
      list.appendChild(button);
    });
    section.appendChild(list);
    sections.push(section);
  };
  const bookmarkedIds = Object.keys(state.personal.bookmarks);
  const practicedIds = Object.keys(state.personal.practiced).sort((a, b) => String(state.personal.practiced[b]).localeCompare(String(state.personal.practiced[a])));
  const notedIds = Object.keys(state.personal.notes);
  addSection("Bookmarked", bookmarkedIds);
  addSection("Practiced", practicedIds, (id) => `Practiced ${state.personal.practiced[id]}`);
  addSection("Notes", notedIds, (id) => {
    const text = state.personal.notes[id] || "";
    return text.length > 160 ? `${text.slice(0, 157)}…` : text;
  });
  els.browseContent.appendChild(note);
  if (!sections.length) {
    const empty = document.createElement("p");
    empty.className = "browse-note";
    empty.textContent = "Your shelf is empty. Open any guide and press Bookmark, Mark practiced, or write a note.";
    els.browseContent.appendChild(empty);
    return;
  }
  sections.forEach((section) => els.browseContent.appendChild(section));
}

function clearSearchFilters() {
  state.activeConfidence = "all";
  state.activeSection = "all";
  if (els.confidenceSelect) els.confidenceSelect.value = "all";
  if (els.sectionSelect) els.sectionSelect.value = "all";
  if (!state.settings.lite) {
    state.activeCategory = "all";
    if (els.categorySelect) els.categorySelect.value = "all";
  }
  runSearch();
}

function handleGlobalKeydown(event) {
  const modal = topModal();
  if (!modal) return;
  if (event.key === "Escape") {
    event.preventDefault();
    if (modal === els.manualModal) closeManual();
    else if (modal === els.browseModal) closeModal(els.browseModal);
    else closeModal(modal);
    return;
  }
  if (event.key !== "Tab") return;
  const focusable = Array.from(modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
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

/* ---------- PWA service worker ---------- */

async function setupServiceWorker() {
  if (state.singleFile) return;
  if (!("serviceWorker" in navigator)) {
    showBanner("This browser cannot save the app for offline use. Search still works after the manuals load.", "warn");
    return;
  }
  if (window.location.protocol === "file:") {
    showBanner("Open the app from its web address to use it offline.", "warn");
    return;
  }
  try {
    await navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" });
    await navigator.serviceWorker.ready;
  } catch (error) {
    showBanner("Offline saving is not ready. The app still works, but it may need a connection.", "warn");
  }
}

/* ---------- Events and boot ---------- */

function cleanOldAiStorage() {
  try {
    ["osb.searchOnly", "osb.selectedTier", "osb.selectedCpuTier", "osb.cachedByTier"].forEach((key) => {
      window.localStorage.removeItem(key);
    });
  } catch (error) {
    // Old preference cleanup is best-effort.
  }
  if ("caches" in window) {
    caches.delete("osb-transformers-cache").catch(() => {});
  }
}


function applySearch(query, shouldScroll) {
  const text = String(query || "");
  els.searchInput.value = text;
  state.query = text;
  els.searchClear.hidden = text.length === 0;
  runSearch();
  if (shouldScroll) {
    const panel = byId("search-panel");
    if (panel) panel.scrollIntoView({ block: "start" });
    els.searchInput.focus({ preventScroll: true });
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
    selectCategory(els.categorySelect.value);
  });

  els.confidenceSelect.addEventListener("change", () => {
    state.activeConfidence = els.confidenceSelect.value;
    runSearch();
  });

  els.sectionSelect.addEventListener("change", () => {
    state.activeSection = els.sectionSelect.value;
    runSearch();
  });

  els.searchResults.addEventListener("click", (event) => {
    if (event.target.closest("[data-open-browse]")) {
      openBrowse("az");
      return;
    }
    const categoryCard = event.target.closest("[data-category-id]");
    if (categoryCard) {
      selectCategory(categoryCard.dataset.categoryId);
      return;
    }
    const card = event.target.closest("[data-manual-id]");
    if (card) openManual(card.dataset.manualId);
  });

  els.searchEmpty.addEventListener("click", (event) => {
    const manualButton = event.target.closest("[data-manual-id]");
    if (manualButton) {
      openManual(manualButton.dataset.manualId);
      return;
    }
    if (event.target.closest("[data-clear-filters]")) {
      clearSearchFilters();
      return;
    }
    if (event.target.closest("[data-open-browse]")) openBrowse("az");
  });

  if (els.activeFilters) {
    els.activeFilters.addEventListener("click", (event) => {
      if (event.target.closest("[data-clear-filters]")) clearSearchFilters();
    });
  }

  document.addEventListener("click", (event) => {
    const opener = event.target.closest("[data-open-guide]");
    if (opener) {
      event.preventDefault();
      openManual(opener.dataset.openGuide);
      return;
    }
    const link = event.target.closest("a[data-guide-id]");
    if (link) {
      event.preventDefault();
      openManual(link.dataset.guideId, { keepFocus: true });
    }
  });

  els.quickArea.addEventListener("click", (event) => {
    const button = event.target.closest(".quick-btn");
    if (!button) return;
    applySearch(button.dataset.prompt || button.textContent.trim(), true);
  });

  els.morePromptsToggle.addEventListener("click", () => {
    const show = els.morePrompts.hidden;
    els.morePrompts.hidden = !show;
    els.morePromptsToggle.setAttribute("aria-expanded", String(show));
    els.morePromptsToggle.textContent = show ? "Fewer questions" : "More questions";
  });

  if (els.filtersToggle && els.filtersDrawer) {
    els.filtersToggle.addEventListener("click", () => {
      const show = els.filtersDrawer.hidden;
      els.filtersDrawer.hidden = !show;
      els.filtersToggle.setAttribute("aria-expanded", String(show));
    });
  }

  if (els.startToggle && els.startBody) {
    els.startToggle.addEventListener("click", () => {
      const show = els.startBody.hidden;
      els.startBody.hidden = !show;
      els.startToggle.setAttribute("aria-expanded", String(show));
      if (els.startToggleLabel) els.startToggleLabel.textContent = show ? "Close practice checklist" : "Open practice checklist";
    });
  }

  if (els.mainMenu) {
    const menuSummary = els.mainMenu.querySelector("summary");
    const closeMainMenu = () => {
      if (state.lastFocused && els.mainMenu.contains(state.lastFocused)) state.lastFocused = menuSummary;
      els.mainMenu.open = false;
    };
    if (menuSummary) {
      els.mainMenu.addEventListener("toggle", () => {
        menuSummary.setAttribute("aria-label", els.mainMenu.open ? "Close library menu" : "Open library menu");
      });
    }
    [els.browseOpen, els.offlineOpen, els.displayOpen].forEach((button) => button.addEventListener("click", closeMainMenu));
    document.addEventListener("click", (event) => {
      if (els.mainMenu.open && !els.mainMenu.contains(event.target)) closeMainMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && els.mainMenu.open) {
        closeMainMenu();
        if (menuSummary) menuSummary.focus();
      }
    });
  }

  els.helperReset.addEventListener("click", () => {
    state.helperNode = "root";
    state.helperTrail = [];
    renderHelper();
  });

  els.startStages.addEventListener("change", (event) => {
    const input = event.target.closest("input[data-task-id]");
    if (!input) return;
    if (input.checked) state.checklist[input.dataset.taskId] = true;
    else delete state.checklist[input.dataset.taskId];
    saveChecklist();
    updateChecklistProgress();
    announce(input.checked ? "Task marked as practiced." : "Task marked as not done.");
  });

  els.startPanel.addEventListener("click", (event) => {
    const find = event.target.closest("[data-prompt]");
    if (!find) return;
    applySearch(find.dataset.prompt || "", true);
  });

  els.startReset.addEventListener("click", () => {
    state.checklist = {};
    saveChecklist();
    els.startStages.querySelectorAll("input[data-task-id]").forEach((input) => {
      input.checked = false;
    });
    updateChecklistProgress();
    announce("Checklist ticks reset.");
  });

  els.startPrint.addEventListener("click", () => printSheet("start"));
  els.bannerClose.addEventListener("click", hideBanner);

  // Manual modal.
  els.manualModalBookmark.addEventListener("click", toggleBookmark);
  els.manualModalPracticed.addEventListener("click", togglePracticed);
  els.manualModalNotes.addEventListener("input", () => saveManualNote(els.manualModalNotes.value));
  els.manualModalPrint.addEventListener("click", () => printSheet("guide"));
  els.manualModalCard.addEventListener("click", printPocketCard);
  els.manualModalClose.addEventListener("click", closeManual);
  els.manualModal.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-modal]")) closeManual();
  });

  // Header dialogs.
  els.browseOpen.addEventListener("click", () => openBrowse("az"));
  els.browseClose.addEventListener("click", () => closeModal(els.browseModal));
  els.browseModal.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-modal]")) closeModal(els.browseModal);
  });
  els.browseFilter.addEventListener("input", () => {
    state.browseFilter = els.browseFilter.value;
    renderBrowse();
  });
  els.browseTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      state.browseTab = tab.dataset.browseTab;
      renderBrowse();
    });
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const nextIndex = (index + (event.key === "ArrowRight" ? 1 : -1) + els.browseTabs.length) % els.browseTabs.length;
      const next = els.browseTabs[nextIndex];
      next.focus();
      next.click();
    });
  });
  els.browseContent.addEventListener("click", (event) => {
    const openButton = event.target.closest("[data-open-guide]");
    if (openButton) {
      event.preventDefault();
      event.stopPropagation();
      const guideId = openButton.dataset.openGuide;
      closeModal(els.browseModal, false);
      openManual(guideId, { keepFocus: true });
      return;
    }
    const manualButton = event.target.closest("[data-manual-id]");
    if (manualButton) {
      event.stopPropagation();
      const guideId = manualButton.dataset.manualId;
      closeModal(els.browseModal, false);
      openManual(guideId, { keepFocus: true });
      return;
    }
    const loadButton = event.target.closest("[data-load-category]");
    if (loadButton) {
      event.stopPropagation();
      const categoryId = loadButton.dataset.loadCategory;
      closeModal(els.browseModal, false);
      state.lastFocused = null;
      selectCategory(categoryId);
      els.searchInput.focus();
      return;
    }
    const printButton = event.target.closest("[data-print-category]");
    if (printButton) {
      event.stopPropagation();
      printIndex(printButton.dataset.printCategory);
    }
  });
  els.browsePrintIndex.addEventListener("click", () => printIndex());
  els.browsePrintForms.addEventListener("click", printBlankForms);
  els.browsePrintBook.addEventListener("click", printFullBook);

  els.offlineOpen.addEventListener("click", () => {
    openModal(els.offlineModal);
    runOfflineCheck();
    els.offlineClose.focus();
  });
  els.offlineClose.addEventListener("click", () => closeModal(els.offlineModal));
  els.offlineModal.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-modal]")) closeModal(els.offlineModal);
  });
  els.offlineRun.addEventListener("click", runOfflineCheck);

  els.displayOpen.addEventListener("click", () => {
    if (els.dataStatus) els.dataStatus.textContent = "";
    openModal(els.displayModal);
    els.displayClose.focus();
  });
  els.displayClose.addEventListener("click", () => closeModal(els.displayModal));
  els.displayModal.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-modal]")) closeModal(els.displayModal);
  });
  els.textSizeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.settings.textSize = button.dataset.textSize;
      saveSettings();
      applySettings();
    });
  });
  els.themeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.settings.theme = button.dataset.themeChoice;
      saveSettings();
      applySettings();
    });
  });
  els.settingNarrow.addEventListener("change", () => {
    state.settings.narrow = els.settingNarrow.checked;
    saveSettings();
    applySettings();
  });
  els.settingLite.addEventListener("change", async () => {
    if (state.singleFile) {
      els.settingLite.checked = false;
      return;
    }
    state.settings.lite = els.settingLite.checked;
    saveSettings();
    applySettings();
    announce(state.settings.lite ? "Low-memory mode on. Pick one category." : "Low-memory mode off. Searching all categories.");
    await loadIndex();
  });
  els.languageSelect.addEventListener("change", async () => {
    state.settings.language = els.languageSelect.value;
    saveSettings();
    applySettings();
    announce(state.settings.language === "en" ? "English guides selected." : "Loading language pack.");
    await loadIndex();
  });
  els.dataExport.addEventListener("click", exportData);
  els.dataImportText.addEventListener("click", () => importDataText(els.dataBox.value));
  els.dataImportFile.addEventListener("change", async () => {
    const file = els.dataImportFile.files && els.dataImportFile.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      importDataText(text);
    } catch (error) {
      if (els.dataStatus) els.dataStatus.textContent = "Could not read that file.";
    }
    els.dataImportFile.value = "";
  });

  document.addEventListener("keydown", handleGlobalKeydown);

  window.addEventListener("online", () => {
    announce("Back online.");
  });
  window.addEventListener("offline", () => {
    announce("You are offline. Cached app files and manuals remain available.");
  });
}

async function init() {
  cacheElements();
  state.singleFile = Boolean(window.__OSB_SINGLE_FILE__ || window.__OSB_INLINE_INDEX__);
  loadChecklist();
  loadPersonal();
  loadSettings();
  if (state.singleFile) state.settings.lite = false;
  applySettings();
  renderStartChecklist();
  renderHelper();
  bindEvents();
  cleanOldAiStorage();
  await loadLanguageRegistry();
  applySettings();
  setupServiceWorker();
  loadIndex();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
