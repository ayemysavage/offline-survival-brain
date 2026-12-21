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
  ["heat", "hot", "heatstroke", "overheating", "sunburn", "cooling", "cool"],
  ["smoke", "carbon", "monoxide", "fumes", "fume", "co", "ventilation", "ventilate", "generator", "generators", "detector"],
  ["sick", "sickness", "ill", "illness", "vomit", "vomiting", "diarrhea", "fever", "infect", "infected", "infection", "infections", "disease", "poison", "poisoning", "poisoned", "nausea"],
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
  ["desalination", "desalinate", "seawater", "saltwater", "salt", "solar", "still", "stills", "distillation", "distill", "reverse", "osmosis", "membrane", "brine", "coastal", "coast"]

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
  { pattern: /\b(child|baby|infant|kid)\b.{0,25}\b(fever|sick|diarrhea|diarrhoea|vomiting|cough|not eating|malnutrition)\b/, terms: ["child", "children", "fever", "diarrhea", "vomiting", "cough", "oral", "rehydration", "illness", "danger"] },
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
  { pattern: /\b(practice checklist|checklist|drills|start here|first week|first month|first year)\b/, terms: ["practice", "checklist", "drills", "today", "week", "month", "year", "roadmap"] }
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

const state = {
  index: null,
  manualById: new Map(),
  chunksByManual: new Map(),
  searchChunks: [],
  keyDocFreq: new Map(),
  chunkCount: 0,
  query: "",
  activeCategory: "all",
  checklist: {},
  lastFocused: null
};

const els = {};

function byId(id) {
  return document.getElementById(id);
}

function cacheElements() {
  els.banner = byId("banner");
  els.bannerText = byId("banner-text");
  els.bannerClose = byId("banner-close");
  els.startPanel = byId("start-panel");
  els.startProgress = byId("start-progress");
  els.startStages = byId("start-stages");
  els.startPrint = byId("start-print");
  els.startReset = byId("start-reset");
  els.searchInput = byId("search-input");
  els.searchClear = byId("search-clear");
  els.categorySelect = byId("category-select");
  els.quickPrompts = byId("quick-prompts");
  els.searchMeta = byId("search-meta");
  els.searchResults = byId("search-results");
  els.searchEmpty = byId("search-empty");
  els.indexError = byId("index-error");
  els.footerStorage = byId("footer-storage");
  els.manualModal = byId("manual-modal");
  els.manualModalCategory = byId("manual-modal-category");
  els.manualModalTitle = byId("manual-modal-title");
  els.manualModalMeta = byId("manual-modal-meta");
  els.manualModalClose = byId("manual-modal-close");
  els.manualModalPrint = byId("manual-modal-print");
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


/* ---------- Start here checklist ---------- */

function loadChecklist() {
  try {
    const raw = window.localStorage.getItem(START_STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : {};
    state.checklist = saved && typeof saved === "object" ? saved : {};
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
    document.body.classList.remove("printing-start", "printing-guide");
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

/* ---------- PWA service worker ---------- */

async function setupServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    showBanner("This browser cannot save the app for offline use. Search still works after the manuals load.", "warn");
    return;
  }
  if (window.location.protocol === "file:") {
    showBanner("Open the app from its web address to use it offline.", "warn");
    return;
  }
  try {
    await navigator.serviceWorker.register("./sw.js", { scope: "./" });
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
    state.activeCategory = els.categorySelect.value;
    runSearch();
  });

  els.searchResults.addEventListener("click", (event) => {
    const card = event.target.closest("[data-manual-id]");
    if (card) openManual(card.dataset.manualId);
  });

  els.quickPrompts.addEventListener("click", (event) => {
    const button = event.target.closest(".quick-btn");
    if (!button) return;
    applySearch(button.dataset.prompt || button.textContent.trim(), true);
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
  els.manualModalPrint.addEventListener("click", () => printSheet("guide"));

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
  loadChecklist();
  renderStartChecklist();
  bindEvents();
  cleanOldAiStorage();
  setupServiceWorker();
  loadIndex();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
