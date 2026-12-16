# Offline Survival Brain

An offline emergency brain for **PocketPal AI** on iPhone and Android, with
an optional **laptop RAG bridge** for `llama-server`. It includes 6 strict
PocketPal Pals, 28 field guides in 7 categories, source and copyright notes,
and scripts to fetch permitted manuals and compact guides for context.

**Built for the real world, not the apocalypse fantasy.** The knowledge base
covers trauma medicine, water and sanitation, shelter and fire, food and
foraging, radio and power, tools and crafting, and people and community. It
mixes current 2026 guidance with practical, lesser-known field skills.

> **Safety warning.** This is an educational backup tool, not a doctor,
> dispatcher, rescue team, or licensed professional. In an emergency, call
> your local emergency number as soon as you can. Field guides contain
> simplified summaries. Always follow official warnings for your area.
> Never eat a wild plant or mushroom unless an expert confirms the
> identification. Never guess doses, measurements, or treatments.

## What is in this repository

| Path | What it is |
|---|---|
| `pals/` | 6 PocketPal v2.0 Pal presets with strict safety-first rules |
| `knowledge-base/` | 28 original field guides + category indexes, updated 2026-12-16 |
| `desktop-server/` | Local RAG proxy and start scripts for macOS, Linux, and Windows |
| `scripts/` | Source manifest, safe manual fetcher, context/JSONL builder |
| `ATTRIBUTION.md` | Sources, licenses, and what is not copied |
| `LICENSE` | MIT license for this repository's original work |

### The 6 Pals

| File | Use it for |
|---|---|
| `pals/01-trauma-medic-pal.json` | Bleeding, airway, CPR, burns, wounds, austere first aid |
| `pals/02-water-shelter-pal.json` | Water treatment, storage, sanitation, shelter, fire, CO |
| `pals/03-foraging-food-pal.json` | Food safety, wild food, foraging, preservation, diets |
| `pals/04-comms-power-pal.json` | Radio, mesh, satellite SOS, offline apps, solar, batteries, repair |
| `pals/05-tools-crafting-pal.json` | Tools, sharpening, knots, lashings, sewing, field crafts |
| `pals/06-people-community-pal.json` | Stress, psychological first aid, groups, conflict, scams, mutual aid |

Each Pal uses `temperature: 0.1`, `top_p: 0.85`, and repeat penalty `1.15`.
All use the same fallback when a fact is not supported:
`INSUFFICIENT DATA — DO NOT GUESS`.

### The 7 knowledge base categories

| Folder | Guides |
|---|---|
| [`01-medical-tccc`](knowledge-base/01-medical-tccc/README.md) | Bleeding/trauma, airway/CPR, burns/heat/cold, wounds/bites |
| [`02-water-sanitation`](knowledge-base/02-water-sanitation/README.md) | Disinfection, storage, sanitation/hygiene, outbreak control |
| [`03-shelter-fire-cold`](knowledge-base/03-shelter-fire-cold/README.md) | Shelter, fire, CO/cold/heat, urban utilities |
| [`04-food-foraging`](knowledge-base/04-food-foraging/README.md) | Food safety/supply, foraging safety, wild food, preservation/diets |
| [`05-radio-solar-repair`](knowledge-base/05-radio-solar-repair/README.md) | Radio/mesh, satellite/offline apps, solar/batteries, repair |
| [`06-tools-crafting`](knowledge-base/06-tools-crafting/README.md) | Tool kit/care, knots/cordage, sewing/leather, field crafts |
| [`07-people-community`](knowledge-base/07-people-community/README.md) | Psychology/PFA, group decisions, conflict/scams, mutual aid/vulnerable people |

Each guide starts with danger signs, then numbered actions, mistakes to
avoid, lesser-known tips, and limits. Every file has source citations and a
confidence tag in its frontmatter.

## Quick start: phone only (no laptop)

### 1. Install PocketPal AI

- iPhone/iPad: [App Store](https://apps.apple.com/us/app/pocketpal-ai/id6502579498)
- Android: [Google Play](https://play.google.com/store/apps/details?id=com.pocketpalai)
- Source and releases: [a-ghorbani/pocketpal-ai](https://github.com/a-ghorbani/pocketpal-ai)

Core offline chat is free. The App Store and Google Play builds offer an
optional one-time **PocketPal Plus** purchase for hands-free voice and the
local API server. Builds from source, and the GitHub APK after v1.23.0,
include the Plus features. You do not need Plus for offline text chat or
for Pals.

### 2. Get a GGUF model (not stored in this repo)

Pick a Q4_K_M model that fits your RAM. Leave room for the app and context:
a 4 GB phone runs best with a 1B model; 6-8 GB phones handle a 4B model.

| Device | Model | Direct file | Size (about) | Context |
|---|---|---|---|---|
| Phone, 4 GB RAM | Gemma 3 1B IT | [gemma-3-1b-it-Q4_K_M.gguf](https://huggingface.co/unsloth/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q4_K_M.gguf) | 0.8 GB | 4096 |
| Phone, 6-8 GB RAM | Gemma 3 4B IT | [gemma-3-4b-it-Q4_K_M.gguf](https://huggingface.co/unsloth/gemma-3-4b-it-GGUF/resolve/main/gemma-3-4b-it-Q4_K_M.gguf) | 2.5 GB | 4096 |
| Phone, 6-8 GB RAM | Qwen3 4B Instruct 2507 | [Qwen3-4B-Instruct-2507-Q4_K_M.gguf](https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf) | 2.5 GB | 4096 |
| Laptop, 16 GB RAM | Qwen3 8B | [Qwen3-8B-Q4_K_M.gguf](https://huggingface.co/unsloth/Qwen3-8B-GGUF/resolve/main/Qwen3-8B-Q4_K_M.gguf) | 5 GB | 8192 |
| Laptop, 16 GB RAM | Gemma 3 12B IT | [gemma-3-12b-it-Q4_K_M.gguf](https://huggingface.co/unsloth/gemma-3-12b-it-GGUF/resolve/main/gemma-3-12b-it-Q4_K_M.gguf) | 7.3 GB | 8192 |

The non-thinking 4B models are recommended for fast, short emergency answers.
Check each model's license and the model card before use. Gemma has its own
license; Qwen models are Apache 2.0.

**Load the model**

1. Open PocketPal, tap the menu (☰) → **Models**.
2. Tap **+** to add a local file, or search Hugging Face inside the app.
3. Tap **Load**, then open the model's settings and set **context size
   (`n_ctx`)** to 4096 on a phone or 8192 on a laptop. Larger uses more RAM.
4. Keep the model file on your phone. Turn on airplane mode and send a test
   message to confirm offline chat works.

### 3. Import the Pals

1. Copy the JSON files from `pals/` to your phone (Files app, AirDrop, USB,
   or cloud drive before you go offline).
2. Open PocketPal → **Pals** screen → tap the **Import pals** button at the
   top right. Pick one JSON file at a time.
3. To import all six at once, put the six JSON objects inside one JSON array
   (`[ {...}, {...} ]`) and import that file. PocketPal accepts one object or
   an array of Pals.
4. Select a Pal in a chat. If the app asks for a model, pick your loaded
   local model. The temperature, top-p, and repeat penalty in the Pal are
   applied from `generation_settings`.

### 4. Use the guides on the phone

Offline models do not know these guides unless you give them the text. To get
exact numbers (bleach drops, boil times, compression depth, temperatures),
paste the relevant guide into the chat when your PocketPal version supports
text or file attachments. Ask a specific question and tell the Pal to answer
from the supplied reference.

Each guide is short enough to fit most phone contexts. The laptop RAG bridge
below does the retrieval automatically.

## Optional: laptop RAG bridge with llama-server

Stock `llama-server` does not retrieve documents. This proxy adds a small
offline BM25 retriever: it finds the top guides for the last user message,
adds them to the system prompt, and forwards the request to `llama-server`.
The model answers with citations like `[1]`, `[2]` and keeps its Pal rules.
Streaming SSE responses pass straight through.

```
Phone (PocketPal)  ->  Wi-Fi  ->  rag_proxy.py :8080  ->  llama-server :9931
                                        |
                                        +--> knowledge-base guides (BM25)
```

### 1. Start llama-server on the laptop

Install [llama.cpp](https://github.com/ggml-org/llama.cpp) and use a model
from the table above. Example:

```bash
llama-server -m models/Qwen3-8B-Q4_K_M.gguf \
  --host 127.0.0.1 --port 9931 -c 8192 -ngl 99 --alias survival-laptop
```

- Keep llama-server on `127.0.0.1`; only the proxy is exposed to the LAN.
- Use `-c 8192` or more. The proxy adds about 3,000-3,700 tokens of context.
- `-ngl 99` offloads layers to a GPU/Metal. Remove it or lower it for
  CPU-only laptops.

### 2. Start the proxy

**macOS / Linux**

```bash
chmod +x desktop-server/start-local-server.sh
./desktop-server/start-local-server.sh --lan
```

**Windows PowerShell**

```powershell
.\desktop-server\start-local-server.ps1 --lan
```

If PowerShell blocks scripts, run:

```powershell
powershell -ExecutionPolicy Bypass -File .\desktop-server\start-local-server.ps1 --lan
```

The first run creates `desktop-server/.venv` and installs `qrcode` (QR) and
`pypdf` (PDF extraction). On first `--lan` run the proxy generates an API key,
saves it to `desktop-server/api-key.txt` (ignored by git), and prints:

- the phone URL, for example `http://192.168.1.50:8080`
- the API key
- a QR code in the terminal and in `desktop-server/logs/connect-qr.svg`
  (PNG too if imaging support is installed)

The QR contains the URL only, never the API key. Both devices must be on the
same trusted Wi-Fi. Allow Python through the firewall if prompted. Some
routers block device-to-device traffic ("AP isolation" or "guest network");
turn that off or use a phone hotspot on the laptop instead.

### 3. Connect PocketPal to the proxy

1. In PocketPal open **Models** → **+** → **Add Remote Model**.
2. Scan the QR, or enter the base URL `http://<laptop-ip>:8080` (do not add
   `/v1`; PocketPal adds it and strips a trailing `/v1` if present).
3. If PocketPal shows a server type, pick **llama.cpp** (the proxy advertises
   `Server: llama.cpp` for auto-detection and proxies `/props`). PocketPal
   v1.20.0 or newer is needed for QR scanning. Current release at build
   time: v1.25.1.
4. Paste the API key from the terminal or `desktop-server/api-key.txt`.
5. Fetch/select the model alias (for example `survival-laptop`), then chat.
   Pick a Pal and ask a question. The proxy injects reference excerpts on
   every turn when matches are found.

**Security:** never port-forward this proxy to the internet. `--lan` binds
`0.0.0.0` only with a required API key. For local testing without a phone,
run `python3 desktop-server/rag_proxy.py` (binds `127.0.0.1:8080`, no key).
Use `--port` and `--upstream` to change defaults. Stop with Ctrl+C.

### Manual checks

```bash
curl -s http://127.0.0.1:8080/health
curl -s -H "Authorization: Bearer $(cat desktop-server/api-key.txt)" \
  http://127.0.0.1:8080/v1/models
```

## Tools for updating and compacting sources

```bash
# List all sources, rights status, and links
python3 scripts/fetch_public_manuals.py

# Download one allowed source or all downloadable ones to knowledge-base/raw/
python3 scripts/fetch_public_manuals.py --id tc4-02.3-2015
python3 scripts/fetch_public_manuals.py --all
python3 scripts/fetch_public_manuals.py --verify

# Compact guides (and PDFs with pypdf) into section-aware ~2,000-token JSONL chunks
python3 scripts/compress_for_context.py
python3 scripts/compress_for_context.py knowledge-base/raw/FM_21-76_Survival_1992.pdf
```

- The fetcher uses the allowlist in `scripts/sources.json`, rejects link-only
  and restricted items, saves SHA-256 checksums in
  `knowledge-base/raw/checksums.json`, and keeps raw PDFs out of git.
- PDF mode needs `pypdf`: use `desktop-server/.venv/bin/python` after the
  start script runs once, or `pip install pypdf`. Markdown mode works with
  plain Python.
- `compress_for_context.py` removes repeated headers/footers and page numbers,
  compacts Markdown tables, chunks at headings up to 2,000 estimated tokens
  with 200-token overlap for long sections, and embeds source/date/confidence
  provenance in every chunk. Output defaults to
  `desktop-server/index/chunks.jsonl` (ignored by git). If that index is
  missing, the proxy builds an in-memory index from the Markdown guides.
- Some official sites block automated downloads from some networks (for
  example, ready.gov or army.mil may return 403/timeouts). The script reports
  failures and continues; open the link in a browser and download manually
  if needed. Only public-domain or clearly reusable sources are allowlisted.

## What is current (dated 2026-12-16)

The guides were written or reviewed on **2026-12-16**. Key updates and
lesser-known details include:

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
- Excluded from copying: TCCC Quick Reference Guide 2017 (restricted to
  U.S./NATO governments), Emergency War Surgery 5th ed. (all rights
  reserved), FM 3-05.70 (restricted distribution), Virginia Tech foraging
  guide (CC BY-NC-SA 4.0), MSU Extension P4173 (all rights reserved), and
  other non-redistributable items.

See [`ATTRIBUTION.md`](ATTRIBUTION.md) for the full source table and
[`LICENSE`](LICENSE) for the MIT license on original work.

## Limits and honest notes

- This repo is for offline education and backup use. Local emergency
  numbers and local laws override anything here.
- No model is perfect. The Pals are instructed to say
  `INSUFFICIENT DATA — DO NOT GUESS` when a number, dose, identification, or
  fact is not supported by the supplied reference. Test your setup before
  you rely on it.
- In development, the proxy was checked with a mock OpenAI-compatible
  upstream; it still needs a real-world test with your `llama-server` and
  phone.
- Download actual model files and permitted PDFs on a normal connection
  before an outage. Keep the repo, Pals, maps, and offline references
  updated a few times a year.
