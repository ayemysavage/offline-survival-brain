#!/usr/bin/env python3
"""Build a translated language pack index for the Offline Survival Brain PWA.

Uses ONLY Python standard library modules. Put translated guides in a folder
such as knowledge-base-es/ with the same category folder layout as
knowledge-base/. Then run:

    python3 scripts/build_language_pack.py --code es --name "Español" \
        --source knowledge-base-es

The script writes web-app/lang/<code>/survival-index.json and updates
web-app/lang/index.json. The app loads that index from the Language menu.
"""

import argparse
import json
import re
from pathlib import Path

import build_survival_index as builder

ROOT = Path(__file__).resolve().parent.parent
LANG_DIR = ROOT / "web-app" / "lang"
REGISTRY_PATH = LANG_DIR / "index.json"


def load_registry():
    registry = {"languages": [{"code": "en", "name": "English", "index": None, "note": "Original English guides"}]}
    if REGISTRY_PATH.exists():
        try:
            saved = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
            if isinstance(saved, dict) and isinstance(saved.get("languages"), list):
                registry = saved
        except (OSError, ValueError):
            pass
    if not any(item.get("code") == "en" for item in registry["languages"] if isinstance(item, dict)):
        registry["languages"].insert(0, {"code": "en", "name": "English", "index": None, "note": "Original English guides"})
    return registry


def main(argv=None):
    parser = argparse.ArgumentParser(description="Build a translated language pack index.")
    parser.add_argument("--code", required=True, help="language code, for example es or fr")
    parser.add_argument("--name", required=True, help="display name in the language menu, for example Español")
    parser.add_argument("--source", help="translated knowledge base folder (default: knowledge-base-<code>)")
    parser.add_argument("--note", default="", help="short note shown on the language option")
    parser.add_argument("--title", default="", help="optional translated index title")
    args = parser.parse_args(argv)

    code = args.code.strip()
    if not re.fullmatch(r"[a-z]{2}(-[A-Za-z]{2})?", code):
        print("Language code must look like es, fr, ar, or pt-BR.")
        return 1
    source = Path(args.source) if args.source else ROOT / f"knowledge-base-{code}"
    if not source.is_absolute():
        source = (ROOT / source).resolve()
    if not source.is_dir():
        print(f"Translated source folder not found: {source}")
        print("Create it first, or pass --source with the folder path.")
        return 1

    builder.KNOWLEDGE_BASE = source
    index, scanned, skipped_index, warnings = builder.build_index()
    if not index["manuals"]:
        print("No translated guides were found. Check the folder and frontmatter.")
        return 1
    index["title"] = args.title or f"Offline Survival Brain — {args.name} — Survival Manual Index"

    target_dir = LANG_DIR / code
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / "survival-index.json"
    with target.open("w", encoding="utf-8") as fh:
        json.dump(index, fh, ensure_ascii=False, indent=1)
        fh.write("\n")

    registry = load_registry()
    entry = {
        "code": code,
        "name": args.name.strip(),
        "index": "survival-index.json",
        "note": args.note.strip() or f"{index['manual_count']} translated guides",
    }
    languages = [item for item in registry["languages"] if isinstance(item, dict) and item.get("code") != code]
    languages.append(entry)
    languages.sort(key=lambda item: (item.get("code") != "en", str(item.get("code", ""))))
    registry["languages"] = languages
    with REGISTRY_PATH.open("w", encoding="utf-8") as fh:
        json.dump(registry, fh, ensure_ascii=False, indent=2)
        fh.write("\n")

    print(f"Scanned {scanned} translated files (skipped {skipped_index} README files).")
    print(f"Guides: {index['manual_count']} across {len(index['categories'])} categories; chunks: {index['chunk_count']}")
    print(f"Wrote {target.relative_to(ROOT)} ({target.stat().st_size} bytes)")
    print(f"Updated {REGISTRY_PATH.relative_to(ROOT)} with {code} ({entry['name']}).")
    if warnings:
        print(f"\n{len(warnings)} guide warning(s):")
        for issue in warnings:
            print(f"  - {issue}")
    print("Next: check the translation, bump VERSION in web-app/sw.js, run")
    print("scripts/build_survival_index.py, and test the Language menu offline.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
