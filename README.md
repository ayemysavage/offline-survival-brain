# Offline Survival Brain

Offline Survival Brain is a pure offline **Progressive Web App (PWA)** for
phones and laptops. It has zero backend: no server code, no accounts, no API
keys, and no install. It currently includes **177 original field guides in 25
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
rules and safety, textiles, disaster response, transport and cold storage,
animal health and feed, family and mental health care, governance and finance,
and a reference section. The newest guides add field tools, poultry care,
slaughter and wool, oils and edible insects, sanitation gaps, hard-condition
water, child trauma, dementia communication boards, regional hazard sheets,
seizures/stroke/low blood sugar, poisoning and overdose, drowning rescue, and
local identification sheets, plus a glossary, lookalike tables, coverage map,
pocket cards, and a compact field handbook.
It mixes current official guidance with practical, lesser-known field skills.

> **Safety warning.** This is an educational backup tool, not a doctor,
> dispatcher, rescue team, or licensed professional. It assumes no outside
> help is coming and no way to call for help. Field guides contain simplified
> summaries. Use local knowledge and official warnings where you have them.
> Never eat a wild plant or mushroom unless an expert confirms the
> identification. Never guess doses, measurements, or treatments.

## What is in this repository

| Path | What it is |
|---|---|
| [`web-app/`](web-app/) | Complete standalone PWA: instant offline search, manual reader, low-memory mode, language packs. No AI. |
| [`web-app-offline.zip`](web-app-offline.zip) | Ready-to-share archive of `web-app/` for local offline use |
| [`offline-survival-brain.html`](offline-survival-brain.html) | Single-file copy: the app, 177 guides, and styles in one HTML file. Double-click to open. |
| [`print-master.html`](print-master.html) | Numbered paper edition of all 177 guides with contents and a print button |
| [`field-handbook.html`](field-handbook.html) | Compact printable handbook of 14 core guides for a first-aid kit |
| [`offline-survival-share-pack.zip`](offline-survival-share-pack.zip) | One archive to copy to another person: single file, print master, field handbook, PWA, launchers, START-HERE, license, credits |
| [`knowledge-base/`](knowledge-base/) | Currently 177 original field guides + category indexes, updated 2026-12-22 |
| [`scripts/`](scripts/) | Guide maker, check/test/drift tools, core numbers table, index/zip builder, single-file, print master, field handbook, share pack, language pack, source tools |
| [`translations/`](translations/) | Draft Spanish pilot card and review checklist; not shipped in the app |
| [`TESTING.md`](TESTING.md) | Offline acceptance checklist, browser test record, and usability test plan |
| [`.github/workflows/`](.github/workflows/) | Permanent verify and rebuild workflows for GitHub Actions |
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

## The 25 knowledge base categories

| Folder | Guides |
|---|---|
| [`00-thriving-roadmap`](knowledge-base/00-thriving-roadmap/README.md) | Start-here roadmap, household plan template, printable practice checklists, learning path |
| [`01-medical-tccc`](knowledge-base/01-medical-tccc/README.md) | Bleeding/trauma, airway/CPR, burns/heat/cold, wounds/bites |
| [`02-water-sanitation`](knowledge-base/02-water-sanitation/README.md) | Disinfection, storage, sanitation/hygiene, outbreak control, sanitation gaps in floods and high water tables |
| [`03-shelter-fire-cold`](knowledge-base/03-shelter-fire-cold/README.md) | Shelter, fire, CO/cold/heat, urban utilities |
| [`04-food-foraging`](knowledge-base/04-food-foraging/README.md) | Food safety/supply, foraging safety, wild food, preservation/diets, milling/baking/staple cooking, dairy/meat/fish preservation, oils, sweeteners, trapping insects |
| [`05-radio-solar-repair`](knowledge-base/05-radio-solar-repair/README.md) | Radio/mesh, satellite/offline apps, solar/batteries, repair |
| [`06-tools-crafting`](knowledge-base/06-tools-crafting/README.md) | Tool kit/care, knots/cordage, sewing/leather, field crafts |
| [`07-people-community`](knowledge-base/07-people-community/README.md) | Psychology/PFA, group decisions, conflict/scams, mutual aid/vulnerable people |
| [`08-grow-food`](knowledge-base/08-grow-food/README.md) | Garden planning, soil/compost, seeds, staples, chickens/rabbits, goats/milk, bees, fruit/nuts/fish, plant pests/diseases, crop rotation/cover crops/weeds, greenhouses/cold frames/season extension |
| [`09-long-term-health`](knowledge-base/09-long-term-health/README.md) | Chronic illness/medicines, dental, eye/ear/skin, birth/newborn, elder/disability care, splints/rehab, herbs, home infection control, medicine labels, rehydration, pain care |
| [`10-water-at-home`](knowledge-base/10-water-at-home/README.md) | Wells/springs/hand pumps, rainwater, plumbing/gravity systems, greywater, irrigation, water testing, community water systems, small dams/ponds/reservoirs, desalination/coastal water, hard-condition water |
| [`11-energy-heat`](knowledge-base/11-energy-heat/README.md) | Firewood/woodlots, charcoal/briquettes, biogas/compost heat, micro-hydro/wind, passive heating/cooling, lighting, solar heat, fuel storage |
| [`12-building-repair`](knowledge-base/12-building-repair/README.md) | Weatherizing/insulation, roof/windows/mold, earth/masonry, wood/bamboo, stoves/chimneys, site/drainage, safe salvage |
| [`13-workshop-making`](knowledge-base/13-workshop-making/README.md) | Soap, salt/vinegar/ferments, lime/mortar/cement, clay/bricks/kilns, blacksmithing, leather, candles/waxes, hand-tool woodworking, glassmaking/window glass, adhesives/glues, paints/pigments/varnishes/tar, papermaking, field tool making |
| [`14-weather-navigation`](knowledge-base/14-weather-navigation/README.md) | Weather signs, floods, wildfire/smoke, winter storms, heat/drought/dust, map/compass, lost/signaling, foot travel/river crossing |
| [`15-trade-livelihood`](knowledge-base/15-trade-livelihood/README.md) | Barter/markets/value, bookkeeping/inventory, agreements/credit/scrip, storage/pests, cottage trades, measuring/quality |
| [`16-learning-culture`](knowledge-base/16-learning-culture/README.md) | Teaching reading/writing, math/science, library/backups, apprenticeships, early childhood, music/games/stories, local history/arts, printing/bookbinding/copying, civics/media literacy/rumor control, faith/sports/craft clubs |
| [`17-community-safety`](knowledge-base/17-community-safety/README.md) | Neighborhood plans, safety without weapons, fair rules/records, safeguarding, mediation/restitution, inclusion, leadership limits, death/grief/burial |
| [`18-textiles-clothing`](knowledge-base/18-textiles-clothing/README.md) | Fibers/spinning, natural dyes, hand-sewn clothes/shoes, laundry/pests, bedding/quilts/mats, basketry/netting/weaving |
| [`19-disaster-response`](knowledge-base/19-disaster-response/README.md) | Earthquakes/tsunamis/landslides, hurricanes/tornadoes/windstorms, chemical/radiation/hazmat, community firefighting, search and rescue teams, pandemic community response, shelters/mass care, regional hazard sheets |
| [`20-transport-cold-chain`](knowledge-base/20-transport-cold-chain/README.md) | Bicycles/carts repair, pack animals/harness/sledges, boats/rafts/ferries, roads/bridges/fords, root cellars/cold storage, couriers/post/supply routes, transport fuels/lubricants |
| [`21-animal-health-feed`](knowledge-base/21-animal-health-feed/README.md) | Livestock health/vet kit, feed/fodder/silage, breeding/birth/young stock, draft/working animals, fish ponds/aquaculture, working dogs/livestock guardians, poultry care/parasites, slaughter/butchering/wool |
| [`22-family-mind`](knowledge-base/22-family-mind/README.md) | Child health/illness, reproductive health/contraception/STIs, pregnancy loss/miscarriage, long-term mental health/trauma/suicide safety, addiction/substance use, palliative/end-of-life care, dementia communication boards, child trauma by age |
| [`23-governance-finance`](knowledge-base/23-governance-finance/README.md) | Land/property/inheritance records, community treasury/public money, cooperatives/shared tools, money/savings/banking/claims, vital records/public health admin, outside agencies without dependence, community forms/templates |
| [`24-reference-tools`](knowledge-base/24-reference-tools/README.md) | Plain-language glossary, lookalike safety tables, coverage map and gaps, pocket cards |

Each guide starts with danger signs, then an **If no help is coming** section,
numbered actions, mistakes to avoid, lesser-known tips, limits, and a
**See also** list of related guides. Every guide assumes no outside services,
rescue, or phone calls are coming. Every file has source citations and a
confidence tag in its frontmatter.

## What the PWA does

- **First 5 minutes card:** five pinned steps (bleeding, airway/CPR, fire or fumes, safe water, check people). Tap a step to open its guide. A pocket-cards button opens the printable cards.
- **Offline search across all 177 guides** using `web-app/data/survival-index.json`. Matching uses whole words, so "eat" does not match "heat" or "leather". Typo-tolerant search catches small spelling errors; built-in synonym groups, urgent-phrase rules, and curated best-guide pins lead plain questions such as "broken arm", "passed out", "baby not breathing", "dirty water", "heat stroke", "took too many pills", "severe allergic reaction", "store water", or "earthquake" to the right guide.
- **Filters and no-match help:** filter by category, confidence level, or guide section (Danger signs, Do not, Limits, and more). A **Filter on** bar shows active filters and clears them in one tap. When nothing matches, the app suggests nearest topics and offers one-tap **Clear filters** and **Browse all guides**.
- **Emergency helper and quick questions:** a fixed question tree (no AI) asks what is happening and opens the right guide. 29 quick-question buttons in life-threat, daily-needs, and thrive groups fill the search box using the same local search.
- **Start here checklist** with four stages: Today, First Week, First Month, and First Year. Ticks, bookmarks, practiced dates, notes, and display settings stay in this browser only, never on a server. **Print checklist** makes a clean paper sheet; every task has a **Find guide** button.
- **Browse all:** list all guides A-Z, browse the 25 categories, and open **My shelf** to see bookmarks, practiced dates, and notes. Search, quick questions, and manual reading work in any modern browser with no network.
- **Manual reader:** danger warnings, source metadata, a section table of contents, bookmark and practiced buttons, per-guide notes (they reopen with the guide), See also links to related guides, tables, task boxes, and printable forms.
- **Display & data:** small, normal, large, and extra-large text; dark, light, and high-contrast themes; narrow text column; **low-memory mode**; language pack menu; and JSON **export/import** to back up ticks, bookmarks, notes, and settings.
- **Low-memory mode for old phones:** loads a small manifest and one category file at a time from `web-app/data/categories/`. Turn it off to search all 177 guides at once; the category picker returns to **All manuals**. The single-file copy does not use low-memory mode.
- **Language packs:** the app can load a translated library with the same shell. English is the only pack shipped; see [`web-app/lang/README.md`](web-app/lang/README.md) and `scripts/build_language_pack.py`. Safety text needs fluent human review.
- **Offline check:** shows whether the network is online, the service worker is active, the app shell, full index, and all 25 category files are cached, plus the app version, guide count, and storage used. Use it before an Airplane Mode test.
- **Printing:** print a pocket card, one guide, a category index list, the full field index, blank fill-in forms, or the full book with numbered guides and a table of contents. Separate files `print-master.html` and `offline-survival-brain.html` give a paper book and a one-file app.
- **Single-file copy:** `offline-survival-brain.html` contains the app, full index, styles, and icons, so it works offline by double-click with no server or service worker.
- **Offline saving:** the service worker pre-caches the app shell, full index, manifest, all 25 category files, and installed language packs. JSON data uses network-first so new guides appear on the next online open; app files are cache-first. On update, old caches are removed. There is no AI, no model download, no Web Worker, no external runtime, and no data sent anywhere.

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
5. After the first online open, open **Offline check** and wait until it says
   ready. Then test in Airplane Mode: search, quick questions, the helper, the
   Start here checklist, the category menu, low-memory mode (one category),
   and the manual reader should all work. Nothing is uploaded and no AI model
   is downloaded.

### Single-file copy, print master, field handbook, and share pack

- **Single-file copy:** open [`offline-survival-brain.html`](offline-survival-brain.html)
  in any modern browser. It contains the app, full index, styles, and icons, so
  it works offline from a USB drive, SD card, or email attachment with no
  server. Low-memory mode is off in this copy because the whole index is inside
  the file.
- **Print master:** open [`print-master.html`](print-master.html), press
  **Print this book**, and turn on page numbers in your browser print box. It
  has all 177 guides with guide numbers and a table of contents.
- **Field handbook:** open [`field-handbook.html`](field-handbook.html) and
  press **Print handbook**. It is a short, compact paper handbook of 14 core
  guides with compact type and a contents page. Print it double-sided and keep
  it with your first-aid kit.
- **Share pack:** copy [`offline-survival-share-pack.zip`](offline-survival-share-pack.zip)
  to another person. It holds the single file, print master, field handbook,
  `web-app/` and launchers, `START-HERE.txt`, `LICENSE`, and `ATTRIBUTION.md`.
  Inside the app, you can also print pocket cards, a category index, blank
  forms, the full book, or one guide.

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
number or type a new folder name such as `25-transport`), file name, and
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
example `knowledge-base/25-transport/`. Add a `README.md` whose first line is
the display name, for example `# 25 — Transport and Logistics`. The PWA reads that
heading for the category menu and filter. The quick guide maker does this for
you when you type a new folder name.

### Check guides, rebuild the index, and refresh generated files

All scripts use only Python 3 standard library modules (no `pip` or `npm`).
After adding or editing guides, run these from the repository root:

```bash
python3 scripts/check_library.py          # sections, wording, core numbers, links, length
python3 scripts/add_cross_links.py        # adds or refreshes ## See also links
python3 scripts/readability_pass.py       # wraps long prose lines and splits long paragraphs
python3 scripts/build_survival_index.py   # full index, manifest, 25 category files, zip
python3 scripts/build_single_file.py      # offline-survival-brain.html
python3 scripts/build_print_master.py     # print-master.html
python3 scripts/build_field_handbook.py   # field-handbook.html
python3 scripts/build_share_pack.py       # offline-survival-share-pack.zip
python3 -m unittest discover -s scripts -p "test_*.py"   # checker self-tests
python3 scripts/verify_build.py           # compares generated files with a fresh rebuild
```

- `check_library.py` checks danger-sign and section rules, banned outside-help
  and AI wording, broken See also links, long lines, and long paragraphs. It
  also flags unqualified wording that sends readers to outside care or
  authorities, runs the wording checks on category READMEs, and compares safety
  numbers with the canonical values in `scripts/core_numbers.json`. It supports
  `--guide PATH`, `--no-warnings`, and `--errors-only`.
- `core_numbers.json` is the single numbers table for values repeated across
  guides: water boiling, bleach wait, ORS, beans, bleeding pads, dehydration,
  burn and chemical flushes, frostbite, food temperature, cooking and
  pasteurizing temperatures, generator distance, CPR, low-acid canning, and
  animal bite washing. `test_check_library.py` proves the checks catch known
  bad sentences and accept safe qualified ones.
- `verify_build.py` copies the source tree to a temp folder, runs every
  builder, and compares the JSON, HTML, and ZIP bytes with the working tree.
  ZIP files use fixed timestamps, so a clean rebuild is byte-identical. It also
  checks that the app version strings agree.
- `add_cross_links.py` adds up to four related-guide links to every guide and
  is safe to run again. `readability_pass.py` wraps prose lines at about 100
  characters and splits paragraphs over four sentences. It skips tables,
  frontmatter, and fenced code blocks so forms and data stay exact.
- `build_survival_index.py` scans all guides (except `README.md` files and
  `knowledge-base/raw/`), extracts titles, categories, warnings, sources, and
  search keywords, and writes:
  - `web-app/data/survival-index.json` (full index used for normal search),
  - `web-app/data/index-manifest.json` and `web-app/data/categories/*.json`
    (used by low-memory mode), and
  - `web-app-offline.zip` (archive of the web app). Use `--no-zip` to skip the
    archive.
- `build_single_file.py`, `build_print_master.py`, `build_field_handbook.py`,
  and `build_share_pack.py` rebuild the one-file app, the numbered paper book,
  the compact field handbook, and the share archive. Rebuild them after any
  guide, index, or app change.

### Test and publish your change

1. Run `python3 scripts/check_library.py`, the checker self-tests, and
   `python3 scripts/verify_build.py`; fix errors. Use `--guide PATH` to check
   one guide.
2. Open the live PWA or run the local launcher from `web-app/`. Search for a
   phrase from the new guide, try a small typo, use filters, open the guide, and
   run **Offline check**. On a phone, use the checklist in `TESTING.md`.
3. Run the builders above so the index, split category files,
   `web-app-offline.zip`, single file, print master, field handbook, and share
   pack all match the guides, then run `python3 scripts/verify_build.py`.
4. Publish by pushing or merging to `main`. GitHub Pages serves the `main`
   branch root, so the live `/web-app/` updates from that push. Permanent
   workflows in `.github/workflows/` replace the old temporary upload:
   `verify.yml` runs the guide check, self-tests, and build-drift check on
   pushes and pull requests; `rebuild.yml` can be run by hand to rebuild and
   commit generated files. When the PWA is online, its service worker fetches
   JSON data from the network first, so new guides appear on the next online
   open without reinstalling the app. Offline, it uses the last cached copy.
5. If you change app files (`index.html`, `app.js`, `styles.css`,
   `manifest.json`, or `sw.js`), bump `VERSION` in `web-app/sw.js` and
   `APP_VERSION` in `web-app/app.js` (and the static version text in
   `web-app/index.html`) so installed PWAs replace their cached app shell and
   category files. `verify_build.py` fails if the three strings differ.

### Optional: add plain-language search words

Exact words in a new guide are searchable immediately. If a new topic uses
words people may not type, add a related word group to `QUERY_TERM_GROUPS` and
matching phrase rules to `QUERY_PHRASE_GROUPS` near the top of `web-app/app.js`,
then bump the app version and rebuild.

### Optional: add a translated language pack

The app has a language menu under **Display & data**. No translated guides ship
by default. Safety, medical, and technical text must be reviewed by a fluent
human before release; do not ship machine translation without review. A draft
Spanish first-5-minutes card is in [`translations/es/`](translations/es/) for
human review; it is not shipped and not listed in the app menu. Put reviewed
translated guides in `knowledge-base-<code>/` with the same folder layout and
translated category README headings, then run:

```bash
python3 scripts/build_language_pack.py --code es --name "Español" --source knowledge-base-es
```

The script writes `web-app/lang/<code>/survival-index.json` and updates
`web-app/lang/index.json`. See [`web-app/lang/README.md`](web-app/lang/README.md)
for details and limits. Language packs use the full index, not low-memory mode.
Bump the app version and rebuild after adding a pack so the service worker
caches it.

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

## What is current (dated 2026-12-24)

The original 28 guides were written or reviewed on **2026-12-16**. On
**2026-12-21** the library grew in three steps: first 81 new guides (109
guides in 19 categories), then 48 more (157 guides in 24 categories), then
16 more for 173 guides in 25 categories. On **2026-12-22** a safety review fixed
older guides, and then four gap-filling guides and tooling updates brought the
library to **177 guides in 25 categories** and **1175 search chunks**. On
**2026-12-24** a search and filter update improved app search results, and a
design refresh simplified the app with cards and less visible clutter, without
changing the guide count. Guides fixed or added on 2026-12-22 carry
`updated: 2026-12-22`. Every guide has an `## If no help is coming` section
right after its danger signs, and avoids wording that tells the reader to call
emergency services or wait for outside help.

### New in the 2026-12-24 design refresh

- **Calm, simpler home screen:** a warm dark green and amber theme with soft cards, rounded corners, and more space. The default page no longer lists all 177 guides. It shows one **Browse all 177 guides** card instead.
- **Search first:** the search box is in the top card with one **Filters** button. Category, confidence, and section dropdowns open only when needed, and a small badge shows how many filters are on. The **Filter on** bar still shows active filters below.
- **Cards for urgent steps:** **First 5 minutes** is a row of five compact numbered cards. **Quick questions** shows six main cards and hides the other 23 behind **More questions**. The **Emergency helper** is folded behind one line.
- **Less clutter:** **Browse all manuals**, **Offline check**, and **Display & data** sit in one **Menu** button. The **Practice checklist** is folded behind **Open practice checklist**; its progress still shows in the card header. The row of header buttons and the tall all-guide list are gone.
- **Same features:** search ranking, guide pins, filters, low-memory mode, themes, print, notes, bookmarks, backup, and offline cache work as before. The light theme uses a warm paper palette; high contrast keeps strong black, white, and yellow borders. Print styles were kept.
- **App and cache:** `offline-survival-v20` is in `web-app/sw.js`, `web-app/app.js`, and `web-app/index.html`; all generated copies were rebuilt. `TESTING.md` records the v20 checks.

### New in the 2026-12-24 search and filter update

- **Search fixes for safety questions:** a new `QUERY_GUIDE_RULES` table with 20 rules pins the best matching section of 18 named guides to the first result card. Plain or urgent queries now lead with the right guide: dirty, unsafe, or cloudy water and bleach or boiling questions to **Drinking Water Disinfection**; water storage questions to **Water Storage and Emergency Supply**; overdose, "took too many pills", and "took too much medicine" to **Swallowed Poisons and Medicine Overdose**; severe allergic reaction, anaphylaxis, hives, and bites to **Wounds, Bites, and Austere Care**; heat stroke, sunstroke, and heat exhaustion to **Burns, Smoke, Heat, and Cold**; dehydration to **Medicine Labels, Rehydration, and Pain Care**; heart attack, chest pain, and cardiac symptoms to **Chronic Illness and Medicines Without a Pharmacy**; cardiac arrest, "heart stopped", "no pulse", and "not breathing" to **Airway, Choking, and CPR**; sepsis and blood poisoning to **Home Infection Control and Isolation**; knife, stab, and gunshot wounds and body-part cuts to **Bleeding and Trauma**; child or baby fever to **Child Health, Common Illness, and Warning Signs**; and sickness in dogs, chickens, or livestock to their animal guides. Single-hazard earthquake, flood, wildfire, and winter storm queries lead with their own guides, while the quick question that lists several hazards still leads with **Regional Hazard Sheets**. The same rules fix three quick-question buttons that opened the wrong guide: severe allergic reaction, overdose, and earthquake.
- **Better plain-language matching:** one shared `QUERY_PATTERNS` table feeds both synonym expansion and guide pins, so the two lists stay in step. New rules cover dirty water, water storage, overdose, cardiac arrest, heat illness, heart warning signs, sepsis, dehydration, and sharp-force wounds. Storage words win over water treatment, so "safe water storage" leads with storage. `septic tank` and `cut glass` no longer match medical pins; "cut hand on glass" leads with **Bleeding and Trauma**. Questions about dogs, chickens, livestock, or other animals skip the human medical pins. The child breathing and choking phrase matches in either word order, so "choking baby" and "baby choking" both lead with **Airway, Choking, and CPR**. No AI or network call is added.
- **Clear filters:** a new **Filter on** bar shows the active category, confidence, and section filters. It has a one-tap **Show all manuals** button, or **Clear other filters** inside low-memory mode. Turning low-memory mode off now resets the category picker to **All manuals** and searches all 177 guides at once. This works from the checkbox, a language pack, and a backup import. The bar is not a live region, and it is not rebuilt while the same filters stay on.
- **Screen-reader result counts:** the result list no longer uses `aria-live`; the status line above it still announces the match count, so a long list of cards is not read aloud on every search.
- **Rule checks:** `scripts/verify_build.py` now checks every pinned guide ID against the index and runs 63 query-to-guide cases from `scripts/search_regressions.json`; a wrong or missing pin fails the build.
- **App and cache:** `offline-survival-v19` was the build for this search update; the design refresh above is `offline-survival-v20`. `TESTING.md` records the v19 search checks.

### New in the 2026-12-22 gap, numbers, and tooling update

- **Four gap-filling guides (177 guides, 1175 chunks):** seizures, stroke, and low blood sugar; swallowed poisons and medicine overdose; drowning, ice water, and safe water rescue; and a guide for building and double-checking local plant, mushroom, snake, and spider identification sheets.
- **Core numbers table and checks:** `scripts/core_numbers.json` holds the canonical values for 17 safety numbers. `scripts/check_library.py` verifies each core snippet, flags conflicting sentences, and checks category READMEs. `scripts/test_check_library.py` has 10 self-tests that prove known-bad lines are caught and safe qualified lines pass.
- **Build drift check:** `scripts/verify_build.py` runs every builder in a temp copy and compares all JSON, HTML, and ZIP bytes with the working tree. ZIP files use fixed timestamps so a rebuild with no source change is byte-identical. It also fails when the three app version strings disagree.
- **Permanent workflows:** `.github/workflows/verify.yml` runs the guide check, self-tests, and drift check on pushes and pull requests. `.github/workflows/rebuild.yml` rebuilds and commits generated files when run by hand. These replace the old temporary upload-and-dispatch deploy.
- **Compact field handbook:** `field-handbook.html` prints 14 core guides in a short, compact format. It is also included in `offline-survival-share-pack.zip` and its `START-HERE.txt`.
- **Offline and usability testing:** `TESTING.md` records the mobile-size and offline browser checks, the real-phone Airplane Mode checklist, and the three-task usability test script. No new human participants were tested yet.
- **Spanish pilot draft:** `translations/es/` has a draft first-5-minutes card, a printable HTML draft, and a two-reviewer checklist. It is not shipped and not in the language menu until human review is signed.
- **App and cache:** `offline-survival-v17` is in `web-app/sw.js`, `web-app/app.js`, and `web-app/index.html`; all generated copies were rebuilt.

### New in the third 2026-12-21 expansion: reference and field tools

- **New reference category (24 Reference Tools, 4 guides):** a plain-language glossary for field terms; lookalike safety tables for plants, mushrooms, snakes, stings, and chemicals; a coverage map with honest gaps; and pocket cards for the first 5 minutes and key emergencies.
- **New field guides (12):** sanitation gaps (menstrual hygiene, baby waste, flies, flooded latrines, dead animals); hard-condition water (desert, snow and ice, muddy floodwater, high altitude); medicine labels, rehydration, and pain care without a pharmacy; dementia communication boards; child trauma and grief by age; poultry care and parasites; clean slaughter, butchering, and wool; oils, sweeteners, and trapping insects; field tool making (fish hooks, needles, scales, rain gauge, sundial); community forms and fill-in templates; faith, sports, and craft clubs; and regional hazard sheets.
- **Cross-links:** every guide now ends with a `## See also` list (692 links at that step) to related guides.
- **Readability and checks:** long prose lines and paragraphs were wrapped and split, and `scripts/check_library.py` checks section rules, banned outside-help and AI wording, links, and length warnings. `scripts/add_cross_links.py` and `scripts/readability_pass.py` are included.
- **Safety review:** the new guides were reviewed for unsafe wording and checked against core guides for numbers (bleach doses, boiling times, ORS, CPR, hypothermia, wound care, and food safety). Fixes added safer wording for carcass disposal, anaphylaxis positioning, syrup storage, poultry stunning, rain-gauge height, rabies and anaphylaxis glossary entries, and the pocket-card bleach line.
- **Older-guide review (2026-12-22):** the 157 older guides and category indexes were checked again for unsafe outside-help wording and number clashes with the core guides. Fixes removed unqualified instructions to get medical care, report to authorities, contact health services, or wait for officials; made "skilled help if one is already nearby" wording consistent; and matched core numbers for kidney beans (30 minutes hard boil), heavy bleeding (2 pads an hour for 2 hours), chemical and eye flushes (at least 20 minutes), dehydration (no urine for 6 hours), food safety (1 hour above 32 C / 90 F), and bean cooking in a haybox. All guides pass `scripts/check_library.py` with 0 errors and 0 warnings.
- **App changes:** a fixed **Emergency helper** question tree (no AI); **First 5 minutes** pinned card; **29 quick questions** in groups; typo-tolerant search plus category, confidence, and section filters; nearest-topic suggestions and one-tap clear filters when nothing matches; **Browse all** with A-Z, By category (25), and My shelf (bookmarks, practiced dates, notes); per-guide notes that reopen with the guide; table of contents and See also guide links; **Display & data** with text sizes, light and high-contrast themes, narrow column, **low-memory mode** (loads one category at a time from split category files), language pack menu, and JSON **export/import** for ticks, bookmarks, notes, and settings; an **Offline check** that tests the app shell, full index, and all 25 category files; print support for pocket cards, a category index, blank forms, the full book, and one guide.
- **New copies and data:** `offline-survival-brain.html` single-file app (now 177 guides), `print-master.html` numbered book, `offline-survival-share-pack.zip`, split `web-app/data/index-manifest.json` and `web-app/data/categories/*.json`, and a language pack registry with `scripts/build_language_pack.py` (English only shipped; human review required before adding translations).
- **Service worker:** the cache was `offline-survival-v16` at that rebuild, then `offline-survival-v17` (now `offline-survival-v20`; see the 2026-12-24 updates above). It pre-caches the app shell, full index, manifest, all 25 category files, and any installed language packs.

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
  runtime are gone. The service worker cache was `offline-survival-v11` at that step.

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
  matches and suggests nearest topics instead of guessing. Use the guides as a
  backup, not a substitute for local knowledge and practice.
- Download permitted PDFs and references on a normal connection before an
  outage. Keep the repo, guides, maps, and offline references updated a few
  times a year.
- Search runs fully in the browser. Keep the app installed or saved for offline
  use, and test Airplane Mode after the first online open.
- Checklist ticks, bookmarks, practiced dates, notes, and display settings are
  stored in this browser only. They are not uploaded. Use **Display & data ->
  Export data** to save a backup before you clear browser data or change
  phones. Clearing browser data removes them, so print the checklist if you
  want a paper copy.
- Low-memory mode loads one category at a time and needs the category files
  cached for offline use. **Offline check** shows 25 of 25 category files when
  ready. The single-file copy does not use low-memory mode.
- No translated language pack ships by default. A draft Spanish pilot in
  [`translations/es/`](translations/es/) is not shipped until two human
  reviewers sign its checklist. Add translations only after a fluent speaker
  reviews every safety, medical, and technical fact; see
  [`web-app/lang/README.md`](web-app/lang/README.md).
- Real-device tests (low-end Android, iPhone, Airplane Mode install) and a
  new-user usability study are still pending. [`TESTING.md`](TESTING.md) has
  the checklist, the automated browser results, and the usability script.
- Repeated safety numbers live in `scripts/core_numbers.json`. Change a value
  only by updating the table, the core guide, every guide that repeats it, and
  the self-tests together.
