# Knowledge Base

This folder is a 109-guide offline field library for the Offline Survival Brain
PWA, in 19 categories. Every guide is original writing. Facts come from
public-domain, open-license, or clearly permitted official sources, plus
current 2025-2026 updates. The repository does not copy link-only,
noncommercial, or all-rights-reserved documents.

Start with `00-thriving-roadmap/` if you want the big picture. The other
categories are grouped so you can go deep on one topic at a time.

> **Safety first.** These guides are for education and backup use. They do
> not replace training, a dispatcher, a doctor, or local emergency services.
> In a real emergency, call your local emergency number as soon as you can.

## Categories

| Folder | Covers |
|---|---|
| `00-thriving-roadmap/` | Start-here priorities, checklists, 12 foundations, one-year learning path |
| `01-medical-tccc/` | Bleeding, airway, CPR, burns, environmental injury, wounds, austere care |
| `02-water-sanitation/` | Disinfection, storage, sanitation, hygiene, outbreak control |
| `03-shelter-fire-cold/` | Shelter, fire, cold/heat, carbon monoxide, urban utilities |
| `04-food-foraging/` | Food safety, foraging, wild food, preservation, special diets |
| `05-radio-solar-repair/` | Radio and mesh, satellite/offline tools, solar and batteries, repair |
| `06-tools-crafting/` | Tool kits, sharpening, knots, cordage, sewing, field crafts |
| `07-people-community/` | Survival psychology, PFA, group decisions, conflict, mutual aid |
| `08-grow-food/` | Garden planning, soil and compost, seeds, staple crops, chickens/rabbits, goats/milk, bees, fruit/nuts/fish |
| `09-long-term-health/` | Chronic illness and medicines, dental, eye/ear/skin, birth/newborn, elder/disability care, splints/rehab, herbs, home infection control |
| `10-water-at-home/` | Wells/springs/hand pumps, rainwater, plumbing/gravity systems, greywater, irrigation, water testing |
| `11-energy-heat/` | Firewood, charcoal/briquettes, biogas, micro-hydro/wind, passive heating/cooling, lighting, solar heat, fuel safety |
| `12-building-repair/` | Weatherizing, roof/windows/mold, earth/masonry, wood/bamboo, stoves/chimneys, site/drainage, safe salvage |
| `13-workshop-making/` | Soap, salt/vinegar/ferments, lime/mortar, clay/pottery/kilns, blacksmithing, leather, candles, hand-tool woodworking |
| `14-weather-navigation/` | Weather signs, floods, wildfire/smoke, winter storms, heat/drought, map/compass, lost/signaling, foot travel/river crossing |
| `15-trade-livelihood/` | Barter/markets, bookkeeping/inventory, agreements/credit/scrip, storage/pests, cottage trades, measuring/quality |
| `16-learning-culture/` | Reading/writing, math/science, library/backups, apprenticeships, early childhood, music/games/stories, history/arts |
| `17-community-safety/` | Neighborhood plans, safety without weapons, fair rules/records, safeguarding, mediation, inclusion, leadership limits, death/grief/burial |
| `18-textiles-clothing/` | Fibers/spinning, natural dyes, hand-sewn clothes/shoes, laundry/pests, bedding/quilts/mats, basketry/netting/weaving |

Each folder has a `README.md` index and short topic files. Each topic file has
YAML-style frontmatter with `title`, `category`, `updated`, `sources`, and
`confidence`, then quick sections:

- **Danger signs** first.
- **Do this now** as a numbered list.
- **Do not** for common mistakes.
- **Lesser-known** for useful details most guides miss.
- **Limits** for when to get expert help.

## Use in the PWA

The PWA reads `web-app/data/survival-index.json`. That file is built from the
guides in these category folders, not from the PDFs in `raw/`. The search page
and manual reader work without AI. The optional CPU-only AI answers from the
top matching guide excerpts and shows those exact excerpts below each answer.

After you add or edit a guide, run:

```bash
python3 scripts/build_survival_index.py
```

It rebuilds the PWA search index and refreshes `web-app-offline.zip`.

## Add or edit a guide

### Quick start

Run the guide maker from the repository root:

```bash
python3 scripts/new_guide.py
```

It asks for a title, category, file name, and sources. Type a category number
or a new folder name such as `19-transport`. It creates the Markdown guide
with the correct frontmatter and template sections. For a new category, it
also creates the folder and its `README.md`.

### Manual steps

1. Copy an existing guide in the category folder, or make a new `.md` or `.txt`
   file there.
2. Update the frontmatter fields: `title`, `category` (the folder name),
   `updated` (`YYYY-MM-DD`), `confidence` (`high`, `medium`, or `low`), and
   `sources` (a YAML list of source names, dates, and links).
3. Keep `## Danger signs` near the top with short bullet warnings. The PWA uses
   those bullets for the warning box and sends them first to the AI.
4. Put checked facts, exact numbers, and units in the standard sections.
5. For a new category, use a numbered folder such as `19-transport/` and add a
   `README.md` whose first line is the display name, for example
   `# 19 — Transport and Logistics`.
6. Update the category `README.md` table if you want the new guide listed
   there. The PWA does not require this table; it builds its own list from the
   guide files.
7. Rebuild the index and zip:
   `python3 scripts/build_survival_index.py`
8. Open the PWA and search for a phrase from the new guide. If you publish the
   updated repo, the online PWA fetches the new index on its next online open.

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

- `updated: 2026-12-16` or `updated: 2026-12-21` means the guide was written
  or reviewed on that date. The 2026-12-21 batch added categories 08 to 18
  plus the start-here roadmap.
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
