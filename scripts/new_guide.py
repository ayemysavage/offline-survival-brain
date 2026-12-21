#!/usr/bin/env python3
"""Create a new knowledge-base guide from a safe, warning-first template.

Uses ONLY Python standard library modules. Run it from the repository root:

    python3 scripts/new_guide.py

It asks for a title, category, file name, and sources, then writes a Markdown
guide with frontmatter and the standard sections. You can also pass flags:

    python3 scripts/new_guide.py --category 02-water-sanitation \
        --title "Water Filters" --slug 05-water-filters \
        --source "CDC: Water Treatment"

After you edit the guide, rebuild the PWA index and zip:

    python3 scripts/build_survival_index.py
"""

from __future__ import annotations

import argparse
import datetime
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KNOWLEDGE_BASE = ROOT / "knowledge-base"


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "new-guide"


def existing_categories() -> list[Path]:
    if not KNOWLEDGE_BASE.is_dir():
        return []
    return sorted(
        path
        for path in KNOWLEDGE_BASE.iterdir()
        if path.is_dir() and not path.name.startswith(".") and path.name != "raw"
    )


def read_category_title(folder: Path) -> str:
    readme = folder / "README.md"
    if readme.exists():
        try:
            for line in readme.read_text(encoding="utf-8").splitlines():
                match = re.match(r"^#\s+(?:[0-9]+\s*[—–-]\s*)?(.+?)\s*$", line)
                if match:
                    return match.group(1).strip()
        except OSError:
            pass
    return re.sub(r"^[0-9]+[-_ ]*", "", folder.name).replace("-", " ").replace("_", " ").title()


def next_number(folder: Path) -> int:
    numbers = []
    if folder.is_dir():
        for path in folder.iterdir():
            match = re.match(r"^(\d+)[-_]", path.name)
            if match:
                numbers.append(int(match.group(1)))
    return max(numbers, default=0) + 1


def normalize_category_name(value: str, folders: list[Path]) -> str:
    raw = value.strip()
    for folder in folders:
        if raw == folder.name or raw == str(folder):
            return folder.name
    slug = re.sub(r"[^a-z0-9]+", "-", raw.lower()).strip("-")
    if not slug:
        slug = "general"
    if slug in {"raw"} or slug.startswith("."):
        raise ValueError("Choose a category name other than 'raw'.")
    if re.match(r"^\d+[-_]", slug):
        return slug
    return f"{next_number(KNOWLEDGE_BASE):02d}-{slug}"


def ask(prompt: str) -> str:
    try:
        return input(prompt).strip()
    except EOFError:
        print("\nNo input received. Pass flags instead, for example:", file=sys.stderr)
        print("  python3 scripts/new_guide.py --category 02-water-sanitation --title \"Water Filters\"", file=sys.stderr)
        raise SystemExit(2)


def resolve_category(value: str | None, title_value: str | None) -> tuple[str, str, bool]:
    folders = existing_categories()
    resolved = value
    if not resolved:
        print("Categories:")
        for index, folder in enumerate(folders, 1):
            print(f"  {index}. {folder.name} ({read_category_title(folder)})")
        print("  Or type a new folder name, for example: 19-transport")
        resolved = ask("Category number or folder name: ")
    if resolved.isdigit() and 1 <= int(resolved) <= len(folders):
        resolved = folders[int(resolved) - 1].name

    folder_name = normalize_category_name(resolved, folders)
    folder = KNOWLEDGE_BASE / folder_name
    is_new = not folder.exists()
    if is_new:
        default_title = re.sub(r"^[0-9]+[-_ ]*", "", folder_name).replace("-", " ").replace("_", " ").title()
        category_title = title_value
        if not category_title:
            if value is None:
                category_title = ask(f"Category display name [{default_title}]: ") or default_title
            else:
                category_title = default_title
    else:
        category_title = read_category_title(folder)
    return folder_name, category_title, is_new


def quote_yaml(value: str) -> str:
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'


def make_guide(title: str, folder_name: str, updated: str, confidence: str, sources: list[str]) -> str:
    source_lines = "\n".join(f"  - {quote_yaml(source)}" for source in sources)
    return f"""---
title: {quote_yaml(title)}
category: {folder_name}
updated: {updated}
confidence: {confidence}
sources:
{source_lines}
---

# {title}

## Danger signs

- Replace this line with the warning signs that mean "get help now" or "stop".

## Do this now

1. Write the first safe action.
2. Add exact numbers and units only when a source supports them.

## Do not

- List common mistakes to avoid.

## Lesser-known

- Add practical details that most guides miss.

## Limits

- Say when to get expert help or when local rules override this guide.

## Sources

- Add source names, dates, and links here.
"""


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Create a new knowledge-base guide from the standard template.")
    parser.add_argument("--category", help="category folder name, or a new folder name like 19-transport")
    parser.add_argument("--category-title", help="display name for a new category")
    parser.add_argument("--title", help="guide title, for example \"Water Filters\"")
    parser.add_argument("--slug", help="file name without .md (default: next number + title)")
    parser.add_argument("--updated", default=datetime.date.today().isoformat(), help="date in YYYY-MM-DD form (default: today)")
    parser.add_argument("--confidence", choices=("high", "medium", "low"), default=None, help="frontmatter confidence tag (default: medium)")
    parser.add_argument("--source", action="append", default=[], help="source name/date/link; repeat for more sources")
    parser.add_argument("--force", action="store_true", help="overwrite an existing guide file")
    args = parser.parse_args(argv)

    if not KNOWLEDGE_BASE.is_dir():
        print(f"Knowledge base folder not found: {KNOWLEDGE_BASE}", file=sys.stderr)
        return 1
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", args.updated):
        print("--updated must look like 2026-12-17", file=sys.stderr)
        return 2

    title = args.title or ask("Guide title (for example: Water Filters): ")
    if not title:
        print("A guide title is required.", file=sys.stderr)
        return 2

    folder_name, category_title, is_new = resolve_category(args.category, args.category_title)
    folder = KNOWLEDGE_BASE / folder_name

    default_slug = f"{next_number(folder):02d}-{slugify(title)}"
    if args.slug:
        slug = args.slug
    elif args.title is not None and not sys.stdin.isatty():
        slug = default_slug
    else:
        slug = ask(f"File name without .md [{default_slug}]: ") or default_slug
    if slug.lower().endswith(".md"):
        slug = slug[:-3]
    slug = re.sub(r"[^a-zA-Z0-9._-]+", "-", slug).strip("-")
    if not slug:
        slug = default_slug
    guide_path = folder / f"{slug}.md"
    if guide_path.exists() and not args.force:
        print(f"File already exists: {guide_path.relative_to(ROOT)}", file=sys.stderr)
        print("Choose another --slug, or pass --force to overwrite it.", file=sys.stderr)
        return 1

    sources = [source.strip() for source in args.source if source.strip()]
    if not sources and (sys.stdin.isatty() or args.title is None):
        answer = ask("Sources (separate with ';', or press Enter to add them later): ")
        sources = [part.strip() for part in answer.split(";") if part.strip()]
    if not sources:
        sources = ["Add source title, date, and link here"]
    confidence = args.confidence or "medium"
    if not args.confidence and args.title is None:
        answer = ask("Confidence (high/medium/low) [medium]: ").lower()
        if answer in {"high", "medium", "low"}:
            confidence = answer

    folder.mkdir(parents=True, exist_ok=True)
    readme_path = folder / "README.md"
    if is_new and not readme_path.exists():
        readme_path.write_text(
            f"# {category_title}\n\n"
            "Short description of this category.\n\n"
            "| File | Use for |\n"
            "|---|---|\n"
            f"| `{guide_path.name}` | {title} |\n",
            encoding="utf-8",
        )

    guide_path.write_text(make_guide(title, folder_name, args.updated, confidence, sources), encoding="utf-8")
    print(f"Created {guide_path.relative_to(ROOT)}")
    if is_new:
        print(f"Created category README: {readme_path.relative_to(ROOT)}")
    print("Next steps:")
    print("  1. Edit the new guide and replace all placeholder text with checked facts and sources.")
    print("  2. Run: python3 scripts/build_survival_index.py")
    print("     This rebuilds web-app/data/survival-index.json and web-app-offline.zip.")
    print("  3. Open the PWA or local launcher and search for your new guide.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
