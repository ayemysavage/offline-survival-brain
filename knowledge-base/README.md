# Knowledge Base

This folder is a 177-guide offline field library for the Offline Survival Brain
PWA, in 25 categories. Every guide is original writing. Facts come from
public-domain, open-license, or clearly permitted official sources, plus
current 2025-2026 updates. The repository does not copy link-only,
noncommercial, or all-rights-reserved documents.

Start with `00-thriving-roadmap/` if you want the big picture. It holds the
roadmap (`01-thrive-after-collapse-roadmap.md`), a fill-in household plan
(`02-household-plan-template.md`), and printable practice checklists
(`03-practice-checklists.md`). The other categories are grouped so you can go
deep on one topic at a time.

> **Safety first.** These guides are for education and backup use. They
> assume no outside services, rescue, or expert help are coming, and no way
> to call anyone. They do not replace training or a doctor. Field guides
> contain simplified summaries. Use local knowledge where you have it, and
> never guess doses, measurements, or treatments.

## Categories

| Folder | Covers |
|---|---|
| `00-thriving-roadmap/` | Start-here roadmap, household plan template, printable practice checklists, 12 foundations, one-year learning path |
| `01-medical-tccc/` | Bleeding, airway, CPR, burns, environmental injury, wounds, austere care |
| `02-water-sanitation/` | Disinfection, storage, sanitation, hygiene, outbreak control, sanitation gaps in floods and high water tables |
| `03-shelter-fire-cold/` | Shelter, fire, cold/heat, carbon monoxide, urban utilities |
| `04-food-foraging/` | Food safety, foraging, wild food, preservation, special diets, milling/baking/staple cooking, dairy/meat/fish preservation, oils, sweeteners, trapping insects |
| `05-radio-solar-repair/` | Radio and mesh, satellite/offline tools, solar and batteries, repair |
| `06-tools-crafting/` | Tool kits, sharpening, knots, cordage, sewing, field crafts |
| `07-people-community/` | Survival psychology, PFA, group decisions, conflict, mutual aid |
| `08-grow-food/` | Garden planning, soil and compost, seeds, staple crops, chickens/rabbits, goats/milk, bees, fruit/nuts/fish, plant pests/diseases, crop rotation/cover crops/weeds, greenhouses/cold frames/season extension |
| `09-long-term-health/` | Chronic illness and medicines, dental, eye/ear/skin, birth/newborn, elder/disability care, splints/rehab, herbs, home infection control, medicine labels, rehydration, pain care |
| `10-water-at-home/` | Wells/springs/hand pumps, rainwater, plumbing/gravity systems, greywater, irrigation, water testing, community water systems, small dams/ponds/reservoirs, desalination/coastal water, hard-condition water |
| `11-energy-heat/` | Firewood, charcoal/briquettes, biogas, micro-hydro/wind, passive heating/cooling, lighting, solar heat, fuel safety |
| `12-building-repair/` | Weatherizing, roof/windows/mold, earth/masonry, wood/bamboo, stoves/chimneys, site/drainage, safe salvage |
| `13-workshop-making/` | Soap, salt/vinegar/ferments, lime/mortar, clay/pottery/kilns, blacksmithing, leather, candles, hand-tool woodworking, glassmaking/window glass, adhesives/glues, paints/pigments/varnishes/tar, papermaking, field tool making |
| `14-weather-navigation/` | Weather signs, floods, wildfire/smoke, winter storms, heat/drought, map/compass, lost/signaling, foot travel/river crossing |
| `15-trade-livelihood/` | Barter/markets, bookkeeping/inventory, agreements/credit/scrip, storage/pests, cottage trades, measuring/quality |
| `16-learning-culture/` | Reading/writing, math/science, library/backups, apprenticeships, early childhood, music/games/stories, history/arts, printing/bookbinding/copying, civics/media literacy/rumor control, faith/sports/craft clubs |
| `17-community-safety/` | Neighborhood plans, safety without weapons, fair rules/records, safeguarding, mediation, inclusion, leadership limits, death/grief/burial |
| `18-textiles-clothing/` | Fibers/spinning, natural dyes, hand-sewn clothes/shoes, laundry/pests, bedding/quilts/mats, basketry/netting/weaving |
| `19-disaster-response/` | Earthquakes/tsunamis/landslides, hurricanes/tornadoes/windstorms, chemical/radiation/hazmat, community firefighting, search and rescue teams, pandemic community response, shelters/mass care, regional hazard sheets |
| `20-transport-cold-chain/` | Bicycles/carts repair, pack animals/harness/sledges, boats/rafts/ferries, roads/bridges/fords, root cellars/cold storage, couriers/post/supply routes, transport fuels/lubricants |
| `21-animal-health-feed/` | Livestock health/vet kit, feed/fodder/silage, breeding/birth/young stock, draft/working animals, fish ponds/aquaculture, working dogs/livestock guardians, poultry care/parasites, slaughter/butchering/wool |
| `22-family-mind/` | Child health/illness, reproductive health/contraception/STIs, pregnancy loss/miscarriage, long-term mental health/trauma/suicide safety, addiction/substance use, palliative/end-of-life care, dementia communication boards, child trauma by age |
| `23-governance-finance/` | Land/property/inheritance records, community treasury/public money, cooperatives/shared tools, money/savings/banking/claims, vital records/public health admin, outside agencies without dependence, community forms/templates |
| `24-reference-tools/` | Plain-language glossary, lookalike safety tables, coverage map and gaps, pocket cards |

Each folder has a `README.md` index and short topic files. Each topic file has
YAML-style frontmatter with `title`, `category`, `updated`, `sources`, and
`confidence`, then quick sections:

- **Danger signs** first.
- **If no help is coming** for what to do when no outside service, supply, or
  expert can reach you.
- **Do this now** as a numbered list.
- **Do not** for common mistakes.
- **Lesser-known** for useful details most guides miss.
- **Limits** for what the guide cannot do and when skilled care is still
  safer.
- **See also** links to related guides in the same or other categories.

## Use in the PWA

The PWA reads `web-app/data/survival-index.json`. That file is built from the
guides in these category folders, not from the PDFs in `raw/`. Low-memory mode
uses `web-app/data/index-manifest.json` and `web-app/data/categories/*.json`.
Search and the manual reader are pure offline tools with no AI, no model
download, and no network calls. The PWA also has a Start here checklist for
Today, First Week, First Month, and First Year, bookmarks, practiced dates,
notes, and display settings saved in the browser only, with export/import
backups. The single-file copy (`offline-survival-brain.html`), print master
(`print-master.html`), and share pack are built from the same guides.

After you add or edit a guide, run:

```bash
python3 scripts/check_library.py
python3 scripts/add_cross_links.py
python3 scripts/readability_pass.py
python3 scripts/build_survival_index.py
python3 scripts/build_single_file.py
python3 scripts/build_print_master.py
python3 scripts/build_share_pack.py
```

These rebuild the full index, manifest, category files, `web-app-offline.zip`,
single-file app, print master, and share pack. `check_library.py` reports
section problems, unsafe wording, broken links, and readability warnings.

## Add or edit a guide

### Quick start

Run the guide maker from the repository root:

```bash
python3 scripts/new_guide.py
```

It asks for a title, category, file name, and sources. Type a category number
or a new folder name such as `25-transport`. It creates the Markdown guide
with the correct frontmatter and template sections. For a new category, it
also creates the folder and its `README.md`.

### Manual steps

1. Copy an existing guide in the category folder, or make a new `.md` or `.txt`
   file there.
2. Update the frontmatter fields: `title`, `category` (the folder name),
   `updated` (`YYYY-MM-DD`), `confidence` (`high`, `medium`, or `low`), and
   `sources` (a YAML list of source names, dates, and links).
3. Keep `## Danger signs` near the top with short bullet warnings. The PWA uses
   those bullets for the manual warning box. Add `## If no help is coming`
   after them and assume no outside service or phone call is available.
4. Put checked facts, exact numbers, and units in the standard sections.
5. For a new category, use a numbered folder such as `25-transport/` and add a
   `README.md` whose first line is the display name, for example
   `# 25 — Transport and Logistics`.
6. Update the category `README.md` table if you want the new guide listed
   there. The PWA does not require this table; it builds its own list from the
   guide files.
7. Run `python3 scripts/check_library.py` and fix errors, then run the builders
   listed under **Use in the PWA**.
8. Open the PWA and search for a phrase from the new guide. If you publish the
   updated repo, the online PWA fetches the new index on its next online open.
   If you change app files, bump `VERSION` in `web-app/sw.js` and `APP_VERSION`
   in `web-app/app.js` first.

The builder prints a warning when a guide has missing frontmatter fields, a
category name that does not match its folder, or no Danger signs/warnings.
The guide is still indexed, but fix the warning before you rely on it.

## Source rules

- Facts are checked against official or primary sources dated 2025-2026
  where possible, plus established public-domain references for timeless
  skills.
- Older public-domain manuals (for example FM 21-76 from 1992) are used for
  timeless skills such as knots, shelter, and fire. Modern safety guidance
  replaces old medical or rescue advice when they conflict.
- `scripts/sources.json` lists sources with license status and download
  permission. Only sources marked as public domain or openly reusable are
  downloaded by the helper script. Link-only items stay links.
- `ATTRIBUTION.md` gives credit and license summaries.
- Raw downloads in `knowledge-base/raw/` are reference material only. Summarize
  what you need into a guide before expecting the PWA to search it.

## Date and confidence tags

- `updated: 2026-12-16`, `2026-12-21`, or `2026-12-22` means the guide was
  written or reviewed on that date. The 2026-12-21 expansions grew the library
  from 28 to 173 guides in 25 categories: first 81 new guides, then 48 more,
  then 16 more (12 new guides in existing categories plus 4 guides in the new
  `24-reference-tools/` category). The 2026-12-22 review added four gap-filling
  guides (seizures/stroke/low blood sugar, poisoning and overdose, drowning
  rescue, and local identification sheets) for **177 guides in 25 categories**.
  All guides include `## If no help is coming` and `## See also`.
- `confidence: high` means the core facts match multiple current official
  sources. `confidence: medium` means sources are older or vary by region.
- Rules change. Radio frequencies, phone satellite features, battery specs,
  and public health advice must be checked for your country and device.

## Refresh sources

```bash
python scripts/fetch_public_manuals.py            # list sources and status
python scripts/fetch_public_manuals.py --all      # download permitted PDFs
```

Downloaded files go to `knowledge-base/raw/` and are ignored by git.
