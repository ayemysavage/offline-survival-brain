# Knowledge Base

This folder is a concise offline field library. Every guide is original
writing. Facts come from public-domain, open-license, or clearly permitted
official sources, plus current 2026 updates. The repository does not copy
link-only, noncommercial, or all-rights-reserved documents.

> **Safety first.** These guides are for education and backup use. They do
> not replace training, a dispatcher, a doctor, or local emergency services.
> In a real emergency, call your local emergency number as soon as you can.

## Categories

| Folder | Covers |
|---|---|
| `01-medical-tccc/` | Bleeding, airway, CPR, burns, environmental injury, wounds, austere care |
| `02-water-sanitation/` | Disinfection, storage, sanitation, hygiene, outbreak control |
| `03-shelter-fire-cold/` | Shelter, fire, cold/heat, carbon monoxide, urban utilities |
| `04-food-foraging/` | Food safety, foraging, wild food, preservation, special diets |
| `05-radio-solar-repair/` | Radio and mesh, satellite/offline tools, solar and batteries, repair |
| `06-tools-crafting/` | Tool kits, sharpening, knots, cordage, sewing, field crafts |
| `07-people-community/` | Survival psychology, PFA, group decisions, conflict, mutual aid |

Each folder has a `README.md` index and short topic files. Each topic file
has YAML-style frontmatter with `title`, `category`, `updated`, `sources`,
and `confidence`, then quick sections:

- **Danger signs** first.
- **Do this now** as a numbered list.
- **Do not** for common mistakes.
- **Lesser-known** for useful details most guides miss.
- **Limits** for when to get expert help.

## How to use with PocketPal

1. Pick the Pal for the topic (`pals/01-...` to `pals/06-...`).
2. Load a small model that fits your phone RAM (see root `README.md`).
3. Ask a specific question. Add the matching guide text as context when the
   app supports file or text attachments.
4. Without retrieval, the model answers from its training and the Pal
   rules. Treat numbers (doses, water treatment amounts, temperatures) as
   unverified unless they appear in the reference text you supplied.
5. The laptop RAG bridge in `desktop-server/` retrieves relevant guides
   automatically. It works with `llama-server` on the same Wi-Fi.

## Source rules

- Facts are checked against official or primary sources dated 2025-2026
  where possible.
- Older public-domain manuals (for example FM 21-76 from 1992) are used for
  timeless skills such as knots, shelter, and fire. Modern safety guidance
  replaces old medical or rescue advice when they conflict.
- `scripts/sources.json` lists sources with license status and download
  permission. Only sources marked as public domain or openly reusable are
  downloaded by the helper script. Link-only items stay links.
- `ATTRIBUTION.md` gives credit and license summaries.

## Date and confidence tags

- `updated: 2026-12-16` means the guide was written or reviewed on that date.
- `confidence: high` means the core facts match multiple current official
  sources. `confidence: medium` means sources are older or vary by region.
- Rules change. Radio frequencies, phone satellite features, battery specs,
  and public health advice must be checked for your country and device.

## Refresh and rebuild

```bash
python scripts/fetch_public_manuals.py            # list sources and status
python scripts/fetch_public_manuals.py --all      # download permitted PDFs
python scripts/compress_for_context.py --help     # compact guides for RAG
```

Downloaded files go to `knowledge-base/raw/` and are ignored by git.
