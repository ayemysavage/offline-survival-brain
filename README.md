# Offline Survival Brain

Offline Survival Brain is a pure offline **Progressive Web App (PWA)** for
phones and laptops. It has zero backend: no server code, no accounts, no API
keys, and no install. It currently includes **157 original field guides in 24
categories**, source and copyright notes, and simple scripts so you can add
more guides.

Keyword search and the manual reader work immediately and offline. The app
uses no AI, no model downloads, no accounts, and no network calls. Everything
runs in the browser.

**Built for the real world, not the apocalypse fantasy.** The library starts
with a step-by-step roadmap, then covers trauma medicine, water and
sanitation, shelter and fire, food and foraging, radio and power, tools and
crafting, and people and community. It goes further: growing food, long-term
health and care, home water systems, energy and heat, building and repair,
workshop skills, weather and travel, trade, learning and culture, community
rules and safety, and textiles. The newest guides add disaster response,
transport and cold storage, animal health and feed, family and mental health
care, and governance and finance. It mixes current official guidance with
practical, lesser-known field skills.

> **Safety warning.** This is an educational backup tool, not a doctor,
> dispatcher, rescue team, or licensed professional. It assumes no outside
> help is coming and no way to call for help. Field guides contain simplified
> summaries. Use local knowledge and official warnings where you have them.
> Never eat a wild plant or mushroom unless an expert confirms the
> identification. Never guess doses, measurements, or treatments.

## What is in this repository

| Path | What it is |
|---|---|
| [`web-app/`](web-app/) | Complete standalone PWA: instant offline search and manual reader. No AI. |
| [`web-app-offline.zip`](web-app-offline.zip) | Ready-to-share archive of `web-app/` for local offline use |
| [`knowledge-base/`](knowledge-base/) | Currently 157 original field guides + category indexes, updated 2026-12-21 |
| [`scripts/`](scripts/) | Guide maker, index/zip builder, source manifest, and safe source fetcher |
| [`ATTRIBUTION.md`](ATTRIBUTION.md) | Sources, licenses, and what is not copied |
| [`LICENSE`](LICENSE) | MIT license for this repository's original work |

## Start here

Open [`knowledge-base/00-thriving-roadmap/`](knowledge-base/00-thriving-roadmap/README.md)
first. It has three files:

- `01-thrive-after-collapse-roadmap.md`: a first-72-hours, first-30-days, and
  first-year plan, a one-year learning path, and a table that maps all 12
  foundations of thriving to the guide categories below.
- `02-household-plan-template.md`: a fill-in one-page household plan for
  people, water, food, tools, meeting points, records, and roles.
- `03-practice-checklists.md`: printable checklists for Today, First Week,
  First Month, First Year, and every season, with guide names and search words.

## The 24 knowledge base categories

| Folder | Guides |
|---|---|
| [`00-thriving-roadmap`](knowledge-base/00-thriving-roadmap/README.md) | Start-here roadmap, household plan template, printable practice checklists, learning path |
| [`01-medical-tccc`](knowledge-base/01-medical-tccc/README.md) | Bleeding/trauma, airway/CPR, burns/heat/cold, wounds/bites |
| [`02-water-sanitation`](knowledge-base/02-water-sanitation/README.md) | Disinfection, storage, sanitation/hygiene, outbreak control |
| [`03-shelter-fire-cold`](knowledge-base/03-shelter-fire-cold/README.md) | Shelter, fire, CO/cold/heat, urban utilities |
| [`04-food-foraging`](knowledge-base/04-food-foraging/README.md) | Food safety/supply, foraging safety, wild food, preservation/diets, milling/baking/staple cooking, dairy/meat/fish preservation |
| [`05-radio-solar-repair`](knowledge-base/05-radio-solar-repair/README.md) | Radio/mesh, satellite/offline apps, solar/batteries, repair |
| [`06-tools-crafting`](knowledge-base/06-tools-crafting/README.md) | Tool kit/care, knots/cordage, sewing/leather, field crafts |
| [`07-people-community`](knowledge-base/07-people-community/README.md) | Psychology/PFA, group decisions, conflict/scams, mutual aid/vulnerable people |
| [`08-grow-food`](knowledge-base/08-grow-food/README.md) | Garden planning, soil/compost, seeds, staples, chickens/rabbits, goats/milk, bees, fruit/nuts/fish, plant pests/diseases, crop rotation/cover crops/weeds, greenhouses/cold frames/season extension |
| [`09-long-term-health`](knowledge-base/09-long-term-health/README.md) | Chronic illness/medicines, dental, eye/ear/skin, birth/newborn, elder/disability care, splints/rehab, herbs, home infection control |
| [`10-water-at-home`](knowledge-base/10-water-at-home/README.md) | Wells/springs/hand pumps, rainwater, plumbing/gravity systems, greywater, irrigation, water testing, community water systems, small dams/ponds/reservoirs, desalination/coastal water |
| [`11-energy-heat`](knowledge-base/11-energy-heat/README.md) | Firewood/woodlots, charcoal/briquettes, biogas/compost heat, micro-hydro/wind, passive heating/cooling, lighting, solar heat, fuel storage |
| [`12-building-repair`](knowledge-base/12-building-repair/README.md) | Weatherizing/insulation, roof/windows/mold, earth/masonry, wood/bamboo, stoves/chimneys, site/drainage, safe salvage |
| [`13-workshop-making`](knowledge-base/13-workshop-making/README.md) | Soap, salt/vinegar/ferments, lime/mortar/cement, clay/bricks/kilns, blacksmithing, leather, candles/waxes, hand-tool woodworking, glassmaking/window glass, adhesives/glues, paints/pigments/varnishes/tar, papermaking |
| [`14-weather-navigation`](knowledge-base/14-weather-navigation/README.md) | Weather signs, floods, wildfire/smoke, winter storms, heat/drought/dust, map/compass, lost/signaling, foot travel/river crossing |
| [`15-trade-livelihood`](knowledge-base/15-trade-livelihood/README.md) | Barter/markets/value, bookkeeping/inventory, agreements/credit/scrip, storage/pests, cottage trades, measuring/quality |
| [`16-learning-culture`](knowledge-base/16-learning-culture/README.md) | Teaching reading/writing, math/science, library/backups, apprenticeships, early childhood, music/games/stories, local history/arts, printing/bookbinding/copying, civics/media literacy/rumor control |
| [`17-community-safety`](knowledge-base/17-community-safety/README.md) | Neighborhood plans, safety without weapons, fair rules/records, safeguarding, mediation/restitution, inclusion, leadership limits, death/grief/burial |
| [`18-textiles-clothing`](knowledge-base/18-textiles-clothing/README.md) | Fibers/spinning, natural dyes, hand-sewn clothes/shoes, laundry/pests, bedding/quilts/mats, basketry/netting/weaving |
| [`19-disaster-response`](knowledge-base/19-disaster-response/README.md) | Earthquakes/tsunamis/landslides, hurricanes/tornadoes/windstorms, chemical/radiation/hazmat, community firefighting, search and rescue teams, pandemic community response, shelters/mass care |
| [`20-transport-cold-chain`](knowledge-base/20-transport-cold-chain/README.md) | Bicycles/carts repair, pack animals/harness/sledges, boats/rafts/ferries, roads/bridges/fords, root cellars/cold storage, couriers/post/supply routes, transport fuels/lubricants |
| [`21-animal-health-feed`](knowledge-base/21-animal-health-feed/README.md) | Livestock health/vet kit, feed/fodder/silage, breeding/birth/young stock, draft/working animals, fish ponds/aquaculture, working dogs/livestock guardians |
| [`22-family-mind`](knowledge-base/22-family-mind/README.md) | Child health/illness, reproductive health/contraception/STIs, pregnancy loss/miscarriage, long-term mental health/trauma/suicide safety, addiction/substance use, palliative/end-of-life care |
| [`23-governance-finance`](knowledge-base/23-governance-finance/README.md) | Land/property/inheritance records, community treasury/public money, cooperatives/shared tools, money/savings/banking/claims, vital records/public health admin, outside agencies without dependence |

Each guide starts with danger signs, then an **If no help is coming** section,
numbered actions, mistakes to avoid, lesser-known tips, and limits. Every
guide assumes no outside services, rescue, or phone calls are coming. Every
file has source citations and a confidence tag in its frontmatter.

## What the PWA does

- Instant keyword search across all 157 guides using the pre-built
  `web-app/data/survival-index.json`. Matching uses whole words, so "eat"
  does not match "heat" or "leather".
- Plain-language question search: built-in synonym groups and urgent-phrase
  rules lead questions such as "broken arm", "deep cut", "electric shock",
  "passed out", "baby not breathing", "earthquake", "child fever", or
  "land records" to the right guide. Exact words and phrases get the most
  weight.
- Quick-question buttons fill the search box with a common question and show
  matching manual sections. They use the same local search as typing.
- A **Start here** checklist with four stages: Today, First Week, First Month,
  and First Year. Tick boxes as you practice. A task button fills the search
  box with the guide topic. Progress is saved in this browser only, never on a
  server. A **Print checklist** button makes a clean paper field sheet, and a
  **Print guide** button in the manual reader prints one guide cleanly.
- A category menu for all 24 categories and a full offline manual reader with
  Danger signs / warnings and source metadata. Tap any result or manual card to
  open it.
- Search, quick questions, the Start here checklist, and manual reading work
  in any modern browser with no network. There is no AI, no model download,
  no Web Worker, no external runtime, and no data sent anywhere.
- The service worker caches the app shell, icons, and survival index for
  offline use. On update, old caches are removed.

## Run or install the PWA

### Open it via GitHub Pages

- Live app: `https://ayemysavage.github.io/offline-survival-brain/web-app/`
- The repository Pages source is **`main` branch / root (`/`)**. To enable or
  redeploy it yourself: **Settings -> Pages -> Build and deployment -> Deploy
  from a branch -> `main` / `/`**, then open the `/web-app/` path above.
- You can also copy the `web-app/` folder to any static HTTPS host. All paths
  are relative, so it works at a domain root or a project subpath.
- On a phone, open the Pages URL in Chrome or Safari and choose **Add to Home
  Screen / Install app** for the standalone PWA. Open it once online so the
  service worker caches the app shell, icons, and survival index for offline
  use.

### Run it from `web-app-offline.zip` (local, no GitHub Pages)

1. Download `web-app-offline.zip` from the repository root and extract it.
2. Open the extracted `web-app` folder.
3. Start the local HTTP server and open the browser:
   - **macOS:** double-click `start-mac.command` (or run
     `./start-mac.command`). It serves `http://localhost:8080/` and opens
     your default browser. If double-click is blocked, run
     `chmod +x start-mac.command` first.
   - **Windows:** double-click `start-windows.bat`. It starts a local server
     window on `http://localhost:8080/` and opens your default browser.
   - **Manual fallback:** from the `web-app` folder, run
     `python3 -m http.server 8080`, then open `http://localhost:8080/`.
4. Do not open `index.html` via `file://`: browsers block Service Worker
   offline caching and local data/storage requests there. Python 3 is the only
   requirement for the launchers.
5. After the first online open, test in Airplane Mode: search, quick questions,
   the Start here checklist, the category menu, and the manual reader should
   all work. Nothing is uploaded and no AI model is downloaded.

## Add or extend the knowledge base

The PWA builds its search index from Markdown/text files in
`knowledge-base/`. You do not need to edit the web app to add a guide, a whole
new category, or a new source.

### Quick method: create a guide from the template

From the repository root, run:

```bash
python3 scripts/new_guide.py
```

It lists the existing categories and asks for a title, category (choose a
number or type a new folder name such as `24-transport`), file name, and
sources. It creates a new guide with the right frontmatter and sections. For a
new category, it also creates the category folder and its `README.md`.

You can also pass flags for a non-interactive run:

```bash
python3 scripts/new_guide.py \
  --category 02-water-sanitation \
  --title "Water Filters" \
  --slug 05-water-filters \
  --source "CDC: Water Treatment" \
  --source "EPA: Emergency Disinfection"
```

Then edit the new file and replace the placeholder text with checked facts and
real sources.

### Manual method: add or copy a guide

1. Put a `.md` or `.txt` file inside an existing category folder, for example
   `knowledge-base/02-water-sanitation/05-water-filters.md`.
   You can also copy an existing guide as a starting point.
2. Start the file with frontmatter and an H1 title:

   ```markdown
   ---
   title: Water Filters — Field Methods
   category: 02-water-sanitation
   updated: 2026-12-17
   confidence: medium
   sources:
     - "CDC: Water Treatment"
     - "EPA: Emergency Disinfection of Drinking Water"
   ---

   # Water Filters — Field Methods

   ## Danger signs

   - List warning signs here.

   ## If no help is coming

   - Say what to do when no outside service or phone call is available.

   ## Do this now

   1. Write numbered actions with exact numbers and units only when a source
      supports them.

   ## Do not

   - List common mistakes.

   ## Lesser-known

   - Add practical details.

   ## Limits

   - Say when to get expert help.
   ```

3. Keep `## Danger signs` near the top. The PWA uses those bullets for the
   manual warning box. Add `## If no help is coming` after them and assume no
   outside service or phone call is available. The builder accepts any `##`
   sections, but the standard sections are: Danger signs, If no help is coming,
   Do this now, Do not, Lesser-known, Limits, and Sources.
4. Set `category` to the folder name. Set `updated` to the review date
   (`YYYY-MM-DD`) and `confidence` to `high`, `medium`, or `low`.
5. Size: aim for short sections. The builder splits long sections into chunks
   of about 1,000 characters, so smaller sections give better search results.

### Add a new category

Use a numbered folder name so it sorts after the existing categories, for
example `knowledge-base/24-transport/`. Add a `README.md` whose first line is
the display name, for example `# 24 — Transport and Logistics`. The PWA reads that
heading for the category menu and filter. The quick guide maker does this for
you when you type a new folder name.

### Rebuild the index and zip

After adding or editing any guide, run one command from the repository root:

```bash
python3 scripts/build_survival_index.py
```

This uses only Python 3 standard library modules (no `pip` or `npm`). It:

- scans all guides in `knowledge-base/` (except `README.md` files and
  `knowledge-base/raw/`),
- extracts titles, categories, warnings, sources, and search keywords,
- rewrites `web-app/data/survival-index.json`, and
- refreshes `web-app-offline.zip` so the shareable archive has the new index.

The command prints guide warnings if a file is missing frontmatter fields, has
a category that does not match its folder, or has no Danger signs. Fix those
warnings and run it again. Use `--no-zip` if you want to rebuild only the
index: `python3 scripts/build_survival_index.py --no-zip`.

### Test and publish your change

1. Open the live PWA or run the local launcher from `web-app/`.
2. Search for a phrase from your new guide and open the manual card.
3. Publish the updated files (`web-app/data/survival-index.json`,
   `web-app-offline.zip`, and the changed guide files). When the PWA is online,
   its service worker fetches `data/survival-index.json` from the network first,
   so the new guide appears on the next online open without reinstalling the
   app. Offline, it uses the last cached copy.
4. If you change app files (`index.html`, `app.js`, `styles.css`, or `sw.js`),
   bump `VERSION` in `web-app/sw.js` so installed PWAs replace their cached app
   shell.

### Optional: add plain-language search words

Exact words in a new guide are searchable immediately. If a new topic uses
words people may not type, add a related word group to `QUERY_TERM_GROUPS` near
the top of `web-app/app.js`, then bump `VERSION` in `web-app/sw.js`.

## Tools for updating sources

```bash
# List all sources, rights status, and links
python3 scripts/fetch_public_manuals.py

# Download one allowed source or all downloadable ones to knowledge-base/raw/
python3 scripts/fetch_public_manuals.py --id tc4-02.3-2015
python3 scripts/fetch_public_manuals.py --all
python3 scripts/fetch_public_manuals.py --verify
```

- The fetcher uses the allowlist in `scripts/sources.json`, rejects link-only
  and restricted items, saves SHA-256 checksums in
  `knowledge-base/raw/checksums.json`, and keeps raw PDFs out of git.
- Downloaded files in `knowledge-base/raw/` are reference material only. The
  PWA does not index PDFs. Read them, write or update a short Markdown guide in
  the matching category folder, then run the index builder again.
- Some official sites block automated downloads from some networks (for
  example, ready.gov or army.mil may return 403/timeouts). The script reports
  failures and continues; open the link in a browser and download manually
  if needed. Only public-domain or clearly reusable sources are allowlisted.

## What is current (dated 2026-12-21)

The original 28 guides were written or reviewed on **2026-12-16**. On
**2026-12-21** the library grew in two steps: first 81 new guides (109 guides
in 19 categories), then 48 more for **157 guides in 24 categories**. The
guides carry `updated: 2026-12-21`. Every guide now has an
`## If no help is coming` section and avoids wording that tells the reader to
call emergency services or wait for outside help.

### New in the second 2026-12-21 expansion: survive, then thrive

- **Disaster response:** earthquakes, tsunamis, and landslides; hurricanes,
  typhoons, tornadoes, and windstorms; chemical spills, radiation, and
  hazardous materials; community firefighting without a fire service;
  organizing search and rescue teams; pandemic response at community level; and
  disaster shelters and mass care.
- **Transport and cold chain:** bicycle and cart repair; pack animals, harness,
  and sledges; boats, rafts, and small ferries; roads, small bridges, and
  fords; root cellars, ice houses, and cold storage; couriers, post, and
  supply routes; and transport fuels, oils, and lubricants.
- **Animal health and feed:** livestock health and vet kits; feed, fodder, and
  silage; breeding, birth, and young stock; draft and working animals; fish
  ponds and small aquaculture; and working dogs and livestock guardians.
- **Family and mind:** child health and illness; reproductive health, family
  planning, and STIs; miscarriage and pregnancy loss; long-term mental health,
  trauma, and suicide safety; addiction and substance use; and palliative and
  end-of-life care.
- **Governance and finance:** land, property, and inheritance records;
  community treasury and public money; cooperatives and shared tools; money,
  savings, banking, and claims when services fail; vital records and public
  health administration; and working with outside agencies without depending
  on them.
- **Expanded existing categories:** milling, baking, and staple cooking;
  dairy, meat, and fish preservation; plant pests and diseases; crop rotation,
  cover crops, and weeds; greenhouses, cold frames, and season extension;
  community water systems; small dams, ponds, reservoirs, and desalination;
  glassmaking, adhesives, paints and varnishes, and papermaking; printing,
  bookbinding, copying, and civics and media literacy.
- **Roadmap and paper tools:** the roadmap now covers all 24 categories and
  points to practice tasks. New guides give a fill-in household plan template
  and printable practice checklists for Today, First Week, First Month, First
  Year, and every season.
- **Text fixes:** stale AI text was removed from the docs. Call-emergency and
  wait-for-help wording was rewritten across the guides and category indexes.
  Every guide now assumes no outside services, no phone calls, and no rescue
  are coming, and has an `If no help is coming` section right after its danger
  signs.
- **App changes:** the search box has a category menu for all 24 categories,
  plain-language search words cover the new topics, and quick-question buttons
  cover core survival and thrive topics. A **Start here** checklist for Today,
  First Week, First Month, and First Year saves ticks in the browser only and
  can print as a clean field sheet. The AI model, chat, worker, and vendored AI
  runtime are gone. The service worker cache is now `offline-survival-v11`.

### New in the first 2026-12-21 expansion

- **Start here roadmap:** first 72 hours, first 30 days, first year, 12
  foundations of thriving, and a one-year learning path.
- **Growing food:** calorie-focused garden planning, soil and compost, seed
  saving, staple crops, chickens and rabbits, goats and clean milk, bees, and
  fruit, nuts, and perennial food.
- **Long-term health and care:** chronic illness and medicine storage, dental
  care, eye/ear/skin care, clean birth and newborn danger signs, elder and
  disability care, splints and rehab, herbal safety, and home infection
  control. These guides give no prescription doses and no DIY surgery,
  extractions, or complicated birth instructions.
- **Home water:** wells, springs, and hand pumps; rainwater harvesting;
  gravity plumbing and tanks; greywater reuse; small-farm irrigation; and
  water testing and troubleshooting.
- **Energy, fuel, and heat:** firewood and woodlots, charcoal and briquettes,
  biogas and compost heat, micro-hydro and small wind, passive heating and
  cooling, lamps and candles, passive solar heat, and fuel storage.
- **Building and repair:** weatherizing and insulation, roof leaks, windows,
  and mold, natural earth and masonry building, wood and bamboo, safe stoves
  and chimneys, homestead drainage, and safe salvage.
- **Workshop and making:** soap, salt/vinegar/ferments, lime and mortar,
  clay/pottery/bricks, blacksmithing, leather and tanning, candles and oils,
  and hand-tool woodworking, with chemical, burn, dust, and fume safety first.
- **Weather, navigation, and travel:** reading weather without forecasts,
  floods, wildfire and smoke, winter storms, heat and dust, map and compass,
  lost and signaling, and foot travel and river crossing.
- **Trade and livelihood:** barter and fair value, bookkeeping and inventory,
  agreements, credit, and local scrip, warehouses and pests, cottage trades,
  and honest measuring.
- **Learning and culture:** teaching reading, writing, math, and science;
  community libraries and offline backups; apprenticeships; early childhood
  play; music, games, and stories; and local history and arts.
- **Community rules and safety:** neighborhood emergency plans, safety
  without weapons, fair rules and records, safeguarding, mediation and
  restitution, inclusion, leadership limits, and death, grief, and burial.
- **Textiles and clothing:** fibers and spinning, natural dyes, hand-sewn
  clothing and shoes, laundry and pests, bedding and quilts, and basketry,
  netting, and weaving.

### Original core updates (2026-12-16)

- **Trauma:** TCCC Guidelines 2026-05-01 and ATP 4-02.11 (March 2026) lead;
  AHA 2025 adult BLS, 5 back blows + 5 abdominal thrusts for choking, and
  TXA as a trained-provider decision.
- **Water:** EPA/CDC bleach table for 6% and 8.25% bleach, boiling time with
  altitude, Cryptosporidium chlorine resistance, SODIS, and WAPI pasteurization
  indicators.
- **Carbon monoxide:** generators outdoors at least 20 ft (6 m) from windows,
  doors, and vents; never charcoal indoors or in a garage.
- **2026 tech:** Meshtastic default LongFast key is public (`AQ==`); Briar in
  maintenance mode since July 2026; iPhone 14+ and Pixel 9+ satellite SOS
  limits; LiFePO4 cold-charging limits; offline maps and Kiwix; 2FA backup
  codes.
- **Tools and crafting:** haybox thermal cooking, rocket stoves, charcloth,
  pine pitch glue, fatwood, natural cordage, lashings, sewing, leather, and
  field repair tricks such as waxed dental floss.
- **People:** WHO/VA psychological first aid, cooperation (not panic) in
  disasters, group roles, fair rationing, de-escalation, mediation, AI voice
  scam defense, reunification, and inclusion of children, older adults, and
  people with disabilities.
- **Lesser-known safety:** cold-water shock, frostbite thawing rules, crush
  syndrome, snakebite myths, floodwater hazards, norovirus vs alcohol rubs,
  ligature/tourniquet logs, and scam red flags.

Guides keep their sources and dates in frontmatter. Radio rules, satellite
features, phone models, and battery specs change quickly: verify those for
your country and device.

## Sources, copyright, and attribution

This repository contains **original summaries and original code**. It does
not copy link-only, noncommercial, or all-rights-reserved documents. Facts
from those sources are cited with links; copying is not needed to use the
information.

- Public-domain documents (U.S. Army, FEMA, EPA, CDC, CISA) are summarized
  and can be downloaded locally by `fetch_public_manuals.py`.
- Credit-required sources (TCCC Guidelines 2026, Sandia PV handbook) keep
  their notices and are credited to Breakaway Media/JSOM and Sandia.
- Link-only sources (WHO PFA, NIFOG, NREL, Apple/Google docs, Meshtastic
  docs, iFixit) are cited and linked only.
- The 2026-12-21 expansions also summarize guidance from FAO, WHO, CDC, NOAA,
  FEMA, USDA, EPA, IFRC, Oxfam, UNICEF, ICRC, UNHCR, the World Bank, ILO,
  USGS, Sphere, INSARAG, WOAH, the International Cooperative Alliance,
  UN-Habitat, the Library of Congress, UNESCO, the Corning Museum of Glass,
  NIST, NIOSH, OSHA, NFPA, the U.S. Department of Energy, NREL, Practical
  Action, and university extension services. These are cited and summarized,
  not copied.
- Excluded from copying: TCCC Quick Reference Guide 2017 (restricted to
  U.S./NATO governments), Emergency War Surgery 5th ed. (all rights
  reserved), FM 3-05.70 (restricted distribution), Virginia Tech foraging
  guide (CC BY-NC-SA 4.0), MSU Extension P4173 (all rights reserved), and
  other non-redistributable items.

See [`ATTRIBUTION.md`](ATTRIBUTION.md) for the full source table and
[`LICENSE`](LICENSE) for the MIT license on original work.

## Limits and honest notes

- This repo is for offline education and backup use, and it assumes no outside
  help is coming. Local knowledge and local laws still matter.
- No search index is perfect. If a topic is not covered, the app shows no
  matches instead of guessing. Use the guides as a backup, not a substitute for
  local knowledge and practice.
- Download permitted PDFs and references on a normal connection before an
  outage. Keep the repo, guides, maps, and offline references updated a few
  times a year.
- Search runs fully in the browser. Keep the app installed or saved for offline
  use, and test Airplane Mode after the first online open.
- The Start here checklist ticks are stored in this browser only. They are not
  uploaded. Clearing browser data removes them, so print the checklist if you
  want a paper copy.
