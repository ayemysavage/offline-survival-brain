#!/usr/bin/env python3
"""Build offline-survival-share-pack.zip: one archive to copy to another person.

It contains the web app and launchers, the single-file HTML copy, the print
master, the compact field handbook, a one-page START-HERE sheet, and
license/credit files. Uses ONLY Python standard library modules. Run after
build_survival_index.py, build_single_file.py, build_print_master.py, and
build_field_handbook.py:

    python3 scripts/build_share_pack.py
"""

import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB_APP = ROOT / "web-app"
OUTPUT_PATH = ROOT / "offline-survival-share-pack.zip"
PREFIX = "offline-survival-share-pack/"

def start_here_text(guide_count, category_count):
    return f"""OFFLINE SURVIVAL BRAIN — START HERE
===================================

What this is
------------
A free, offline library of {guide_count} field guides in {category_count} categories for
surviving an emergency and building a life that works without outside help. It
assumes no outside help is coming and no way to call anyone. It uses no AI, no
accounts, and no network.

What is in this pack
--------------------
1. offline-survival-brain.html
   One single file with the whole app, search index, and styles inside it.
   Double-click it and it opens in any modern browser. This is the easiest copy
   to share by USB drive, SD card, or email attachment. It works offline at once.

2. web-app/
   The installable web app (PWA). It includes:
   - start-mac.command    (macOS launcher: serves http://localhost:8080/)
   - start-windows.bat    (Windows launcher)
   - index.html, app.js, styles.css, sw.js, icons, manifest
   - data/                the search index and per-category files
   To use the installable PWA:
   a. macOS: double-click start-mac.command. If the system blocks it, run
      chmod +x start-mac.command in Terminal first.
   b. Windows: double-click start-windows.bat.
   c. Manual: in the web-app folder run: python3 -m http.server 8080
      Then open http://localhost:8080/ in your browser.
   d. On a phone: copy the web-app folder to any static HTTPS host (or use the
      project GitHub Pages address) and choose Add to Home Screen. Open it once
      online so the service worker saves the files.

3. print-master.html
   A numbered paper edition of all {guide_count} guides with a table of contents.
   Open it in a browser, press "Print this book", and turn on page numbers in
   the print box. Keep a paper copy where your household can reach it.

4. field-handbook.html
   A short, compact paper handbook of core life-safety guides. Print it
   double-sided and keep it with your first-aid kit.

5. LICENSE and ATTRIBUTION.md
   The MIT license for original work and the source credits.

Quick start (first 5 minutes)
-----------------------------
1. Stop severe bleeding: press hard on the wound and add layers.
2. Not breathing or choking: start CPR or choking steps from the guide.
3. Fire, smoke, or fumes: move to clean air. Never burn charcoal or run a
   generator indoors.
4. Make water safe: boil 1 minute at a rolling boil (3 minutes above
   2,000 m / 6,500 ft), or use a tested filter or chlorine method.
5. Check people and count supplies: children, older adults, disabled people,
   pregnant people first.

In the app
----------
- Search by word or question, with spelling help and confidence and section
  filters. Quick questions and a fixed Emergency Helper lead to named guides.
- First 5 minutes card, Start here checklist (Today, First Week, First Month,
  First Year), and printable checklists.
- Browse all guides A-Z, by category, and My shelf (bookmarks, practiced dates,
  notes saved in this browser only).
- Display controls: text size, light theme, high contrast, narrow column.
- Offline check shows whether the app, index, and category files are cached.
- Export and import ticks, bookmarks, notes, and settings as a backup file.
- Print pocket cards, category indexes, blank forms, the full book, or a guide.
- Low-memory mode loads one category at a time for old phones. Offline check
  shows whether the app, full index, and all {category_count} category files are saved.
- Language packs: English only at present. See web-app/lang/README.md to add
  a pack reviewed by fluent speakers.

Test offline
------------
For the single file: turn off Wi-Fi or use Airplane Mode, then open the file.
For the PWA: open it once online, wait for Offline check to say ready, then
turn on Airplane Mode and test search, quick questions, and opening a guide.
Your checklist ticks and notes stay on that device and are never uploaded.

Safety
------
This is an educational backup tool, not a doctor, midwife, or licensed
professional. It contains simplified summaries and gives no prescription doses.
Use local knowledge, local laws, and skilled people where you can. Never eat a
wild plant or mushroom unless a local expert confirms it. Never guess doses,
measurements, or treatments.
"""


def should_skip(path):
    parts = path.relative_to(ROOT).parts
    return any(part.startswith(".") or part == "__pycache__" for part in parts) or path.name == ".DS_Store"


ZIP_DATE_TIME = (2026, 1, 1, 0, 0, 0)


def add_bytes(archive, name, data):
    """Add bytes with a fixed timestamp so rebuilds are byte-identical."""
    if isinstance(data, str):
        data = data.encode("utf-8")
    info = zipfile.ZipInfo(name, date_time=ZIP_DATE_TIME)
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o100644 << 16
    archive.writestr(info, data)


def add_file(archive, source, arcname):
    add_bytes(archive, arcname, source.read_bytes())


def main():
    missing = []
    if not (ROOT / "offline-survival-brain.html").exists():
        missing.append("offline-survival-brain.html (run scripts/build_single_file.py)")
    if not (ROOT / "print-master.html").exists():
        missing.append("print-master.html (run scripts/build_print_master.py)")
    if not (ROOT / "field-handbook.html").exists():
        missing.append("field-handbook.html (run scripts/build_field_handbook.py)")
    manifest_path = WEB_APP / "data" / "index-manifest.json"
    if not manifest_path.exists():
        missing.append("web-app/data/index-manifest.json (run scripts/build_survival_index.py)")
    if missing:
        print("Missing files:")
        for item in missing:
            print(f"  - {item}")
        return 1
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    guide_count = int(manifest.get("manual_count", 0))
    category_count = len(manifest.get("categories", [])) or 25

    tmp = OUTPUT_PATH.with_suffix(".zip.tmp")
    count = 0
    with zipfile.ZipFile(tmp, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        add_bytes(archive, PREFIX + "START-HERE.txt", start_here_text(guide_count, category_count))
        count += 1
        for name in [
            "offline-survival-brain.html",
            "print-master.html",
            "field-handbook.html",
            "LICENSE",
            "ATTRIBUTION.md",
        ]:
            source = ROOT / name
            if source.exists():
                add_file(archive, source, PREFIX + name)
                count += 1
        for path in sorted(WEB_APP.rglob("*")):
            if should_skip(path) or not path.is_file():
                continue
            rel = path.relative_to(ROOT).as_posix()
            add_file(archive, path, PREFIX + rel)
            count += 1
    tmp.replace(OUTPUT_PATH)
    size = OUTPUT_PATH.stat().st_size
    print(f"Wrote {OUTPUT_PATH.relative_to(ROOT)} ({size} bytes, {count} files).")
    print("Inside: START-HERE.txt, single-file HTML, print master, field handbook, web-app with launchers, license, credits.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
