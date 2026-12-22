#!/usr/bin/env python3
"""Build the PWA search index and refresh the offline app zip.

Uses ONLY Python standard library modules. No pip installs are required.

The builder auto-detects Markdown/text survival manuals under knowledge-base/
(ignoring knowledge-base/raw and index README files), extracts each manual's
title, category, frontmatter metadata and Danger signs (warnings), then splits
the text into section-aware chunks of about 1,000 characters for instant
keyword search and in-browser retrieval.

It writes:
- web-app/data/survival-index.json (the PWA search index)
- web-app-offline.zip (ready-to-share copy of web-app/)

Run from anywhere:
    python3 scripts/build_survival_index.py
    python3 scripts/build_survival_index.py --no-zip
"""

import argparse
import json
import os
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KNOWLEDGE_BASE = ROOT / "knowledge-base"
WEB_APP_DIR = ROOT / "web-app"
OUTPUT_PATH = WEB_APP_DIR / "data" / "survival-index.json"
DATA_DIR = WEB_APP_DIR / "data"
MANIFEST_PATH = DATA_DIR / "index-manifest.json"
CATEGORY_DATA_DIR = DATA_DIR / "categories"
ZIP_PATH = ROOT / "web-app-offline.zip"
TARGET_CHUNK_CHARS = 1000
MAX_CHUNK_CHARS = 1050
MANUAL_SUFFIXES = {".md", ".txt"}

CATEGORY_NAMES = {
    "00-thriving-roadmap": "Start Here: Thrive After Collapse",
    "01-medical-tccc": "Medical and Trauma",
    "02-water-sanitation": "Water and Sanitation",
    "03-shelter-fire-cold": "Shelter, Fire, Cold, and Urban Disaster",
    "04-food-foraging": "Food and Foraging",
    "05-radio-solar-repair": "Radio, Solar, and Repair",
    "06-tools-crafting": "Tools and Crafting",
    "07-people-community": "People and Community",
    "08-grow-food": "Growing Food",
    "09-long-term-health": "Long-Term Health and Care",
    "10-water-at-home": "Water at Home and on the Land",
    "11-energy-heat": "Energy, Fuel, and Heat",
    "12-building-repair": "Building and Repair",
    "13-workshop-making": "Workshop and Making",
    "14-weather-navigation": "Weather, Navigation, and Travel",
    "15-trade-livelihood": "Trade and Livelihood",
    "16-learning-culture": "Learning and Culture",
    "17-community-safety": "Community Rules and Safety",
    "18-textiles-clothing": "Textiles and Clothing",
    "19-disaster-response": "Disaster Response",
    "20-transport-cold-chain": "Transport and Cold Chain",
    "21-animal-health-feed": "Animal Health and Feed",
    "22-family-mind": "Family and Mind",
    "23-governance-finance": "Governance and Finance",
    "24-reference-tools": "Reference Tools",
}

STOPWORDS = {
    "about", "after", "again", "all", "also", "and", "any", "are", "because", "been", "before",
    "being", "between", "both", "but", "can", "could", "did", "does", "doing", "down", "during",
    "each", "few", "for", "from", "further", "had", "has", "have", "having", "her", "here", "hers",
    "herself", "him", "himself", "his", "how", "into", "its", "itself", "just", "more", "most",
    "not", "now", "off", "once", "only", "other", "our", "ours", "ourselves", "out", "over", "own",
    "same", "she", "should", "some", "such", "than", "that", "the", "their", "theirs", "them",
    "themselves", "then", "there", "these", "they", "this", "those", "through", "too", "under",
    "until", "very", "was", "were", "what", "when", "where", "which", "while", "who", "whom",
    "why", "will", "with", "without", "would", "you", "your", "yours", "yourself", "yourselves",
    "use", "used", "using", "make", "makes", "may", "might", "must", "need", "keep", "kept",
    "get", "gets", "give", "gives", "take", "takes", "one", "two", "three", "first", "other",
    "into", "onto", "than", "then", "them", "they", "their", "there", "these", "those",
}


def parse_frontmatter(text):
    """Return (metadata_dict, body). Supports the small YAML subset in this repo."""
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    meta = {}
    if not text.startswith("---\n"):
        return meta, text
    end = text.find("\n---\n", 4)
    if end == -1:
        return meta, text
    raw = text[4:end]
    body = text[end + 5:]
    key = None
    for line in raw.splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if line.startswith(("  - ", "- ")) and key:
            value = line.split("- ", 1)[1].strip().strip('"').strip("'")
            current = meta.get(key)
            if not isinstance(current, list):
                current = []
            current.append(value)
            meta[key] = current
            continue
        if ":" in line and not line.startswith(" "):
            key, value = line.split(":", 1)
            key = key.strip()
            value = value.strip()
            if value.startswith("[") and value.endswith("]"):
                meta[key] = [v.strip().strip('"').strip("'") for v in value[1:-1].split(",") if v.strip()]
            elif value:
                meta[key] = value.strip('"').strip("'")
            else:
                meta[key] = []
    return meta, body


def clean_inline(text):
    """Remove light Markdown syntax for warning strings and metadata labels."""
    text = re.sub(r"`([^`]*)`", r"\1", text)
    text = re.sub(r"\*\*([^*]*)\*\*", r"\1", text)
    text = re.sub(r"__([^_]*)__", r"\1", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    return re.sub(r"\s+", " ", text).strip()


def category_name_for(folder_name, folder_path):
    """Read a nice category name from the category README, with a safe fallback."""
    readme = folder_path / "README.md"
    if readme.exists():
        try:
            for line in readme.read_text(encoding="utf-8").splitlines():
                m = re.match(r"^#\s+(?:\d+\s*[—–-]\s*)?(.+?)\s*$", line)
                if m:
                    return clean_inline(m.group(1))
        except OSError:
            pass
    return CATEGORY_NAMES.get(folder_name, folder_name.replace("-", " ").replace("_", " ").title())


def category_description_for(folder_path):
    """Read the first plain paragraph under the category README heading."""
    readme = folder_path / "README.md"
    if not readme.exists():
        return ""
    try:
        lines = readme.read_text(encoding="utf-8").splitlines()
    except OSError:
        return ""
    paragraph = []
    started = False
    for line in lines:
        stripped = line.strip()
        if not started:
            if stripped.startswith("# "):
                started = True
            continue
        if not stripped:
            if paragraph:
                break
            continue
        if stripped.startswith(("#", "|", "```")):
            if paragraph:
                break
            continue
        paragraph.append(stripped)
    return clean_inline(" ".join(paragraph))[:320]


def extract_title(meta, body, path):
    if meta.get("title"):
        return clean_inline(str(meta["title"]))
    m = re.search(r"^#\s+(.+?)\s*$", body, re.M)
    if m:
        return clean_inline(m.group(1))
    first = next((ln.strip() for ln in body.splitlines() if ln.strip()), "")
    if first:
        return clean_inline(first.lstrip("# "))[:120]
    return path.stem.replace("-", " ").replace("_", " ").title()


def extract_warnings(meta, body):
    """Collect Danger signs bullets, plus any explicit warning fields."""
    warnings = []
    raw_warnings = meta.get("warnings") or meta.get("warning")
    if isinstance(raw_warnings, str):
        raw_warnings = [raw_warnings]
    if isinstance(raw_warnings, list):
        for item in raw_warnings:
            cleaned = clean_inline(str(item))
            if cleaned:
                warnings.append(cleaned)

    lines = body.splitlines()
    section_re = re.compile(r"^##\s+(.+?)\s*$")
    collecting = False
    section_lines = []
    for line in lines:
        m = section_re.match(line)
        if m:
            if collecting:
                break
            heading = clean_inline(m.group(1)).lower()
            if "danger" in heading or "warning" in heading or "red flag" in heading:
                collecting = True
                section_lines = []
            continue
        if collecting:
            section_lines.append(line)

    # Join wrapped list items. A bullet or numbered item can span several
    # indented lines in Markdown; keep the whole warning together.
    items = []
    current = None
    for line in section_lines:
        stripped = line.strip()
        if not stripped:
            if current is not None:
                items.append(current)
                current = None
            continue
        item_match = re.match(r"^(?:[-*]|\d+[.)])\s+(.+)$", stripped)
        if item_match:
            if current is not None:
                items.append(current)
            current = item_match.group(1).strip()
        elif current is not None and line[:1].isspace():
            current = f"{current} {stripped}"
        else:
            if current is not None:
                items.append(current)
                current = None
    if current is not None:
        items.append(current)

    for item in items:
        cleaned = clean_inline(item)
        if cleaned and len(cleaned) >= 8:
            warnings.append(cleaned)
        if len(warnings) >= 6:
            break

    if not warnings:
        # Fallback: collect explicit WARNING or strong "Never" lines.
        for line in lines:
            cleaned = clean_inline(line.lstrip("-*# ").strip())
            if not cleaned:
                continue
            low = cleaned.lower()
            if low.startswith("warning") or low.startswith("danger") or low.startswith("never "):
                warnings.append(cleaned)

    # Deduplicate while preserving order, and cap each warning length.
    result = []
    seen = set()
    for item in warnings:
        item = item[:260].strip()
        key = item.lower()
        if item and key not in seen:
            result.append(item)
            seen.add(key)
        if len(result) >= 6:
            break
    return result


def clean_body(body, title):
    """Normalize the manual body and drop the duplicate H1 title line."""
    body = body.replace("\r\n", "\n").replace("\r", "\n")
    body = re.sub(r"<!--.*?-->", "", body, flags=re.S)
    lines = [ln.rstrip() for ln in body.splitlines()]
    text = "\n".join(lines).strip()
    # Drop the first H1 if it matches the manual title (or is the first heading).
    text = re.sub(r"^#\s+[^\n]+\n*", "", text, count=1)
    # Remove horizontal rules that add no survival content.
    text = re.sub(r"(?m)^\s*(?:-{3,}|\*{3,}|_{3,})\s*$", "", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    return text


def split_paragraph(paragraph, max_chars):
    """Split one over-long paragraph/list block into <= max_chars pieces."""
    paragraph = paragraph.strip()
    if len(paragraph) <= max_chars:
        return [paragraph] if paragraph else []
    lines = paragraph.splitlines()
    if len(lines) > 1:
        units = [ln.strip() for ln in lines if ln.strip()]
        sep = "\n"
    else:
        units = [u.strip() for u in re.split(r"(?<=[.!?])\s+", paragraph) if u.strip()]
        sep = " "

    atoms = []
    for unit in units:
        if len(unit) <= max_chars:
            atoms.append(unit)
            continue
        # Last resort: hard-split very long units on word boundaries.
        words = unit.split()
        cur = ""
        for word in words:
            if len(word) > max_chars:
                if cur:
                    atoms.append(cur)
                    cur = ""
                for i in range(0, len(word), max_chars):
                    atoms.append(word[i:i + max_chars])
                continue
            if cur and len(cur) + 1 + len(word) > max_chars:
                atoms.append(cur)
                cur = word
            else:
                cur = f"{cur} {word}".strip()
        if cur:
            atoms.append(cur)

    pieces = []
    cur = ""
    for atom in atoms:
        if cur and len(cur) + len(sep) + len(atom) > max_chars:
            pieces.append(cur)
            cur = atom
        else:
            cur = f"{cur}{sep}{atom}" if cur else atom
    if cur:
        pieces.append(cur)
    return pieces


def split_long_text(text, max_chars=MAX_CHUNK_CHARS):
    """Split text into chunks of at most max_chars on paragraph boundaries."""
    pieces = []
    cur = ""
    for paragraph in re.split(r"\n\s*\n", text.strip()):
        paragraph = paragraph.strip()
        if not paragraph:
            continue
        for part in split_paragraph(paragraph, max_chars):
            if cur and len(cur) + 2 + len(part) > max_chars:
                pieces.append(cur)
                cur = part
            else:
                cur = f"{cur}\n\n{part}" if cur else part
    if cur:
        pieces.append(cur)
    return pieces


def split_h2_sections(body):
    """Return [(heading, section_text_including_heading), ...] by level-2 headings."""
    lines = body.splitlines()
    sections = []
    heading = "Overview"
    current = []
    started = False
    for line in lines:
        m = re.match(r"^##\s+(.+?)\s*$", line)
        if m:
            if started and "\n".join(current).strip():
                sections.append((heading, "\n".join(current).strip()))
            elif not started and "\n".join(current).strip():
                sections.append((heading, "\n".join(current).strip()))
            heading = clean_inline(m.group(1))
            current = [line]
            started = True
        else:
            current.append(line)
    if "\n".join(current).strip():
        sections.append((heading, "\n".join(current).strip()))
    return sections


def split_section_atoms(heading, section_text, max_chars=MAX_CHUNK_CHARS):
    """Break an H2 section into list-item/paragraph atoms with the heading glued to the first atom."""
    heading_line = f"## {heading}"
    lines = section_text.strip().splitlines()
    if lines and re.match(r"^##\s+", lines[0]):
        content_lines = lines[1:]
    else:
        content_lines = lines

    blocks = []
    current = []
    in_list_item = False

    def flush_block():
        nonlocal current, in_list_item
        block = "\n".join(current).strip()
        if block:
            blocks.append(block)
        current = []
        in_list_item = False

    for line in content_lines:
        stripped = line.strip()
        if not stripped:
            flush_block()
            continue
        is_item_start = bool(re.match(r"^(?:[-*]|\d+[.)])\s+", stripped))
        if is_item_start:
            flush_block()
            current = [line.rstrip()]
            in_list_item = True
        elif in_list_item:
            # Wrapped continuation line of the current bullet or numbered item.
            current.append(line.rstrip())
        else:
            current.append(line.rstrip())
    flush_block()

    atoms = []
    first = True
    for block in blocks:
        if first:
            budget = max_chars - len(heading_line) - 2
            parts = split_paragraph(block, max(200, budget))
            if parts:
                atoms.append(heading_line + "\n\n" + parts[0])
                atoms.extend(parts[1:])
            first = False
        else:
            atoms.extend(split_paragraph(block, max_chars))
    return atoms


def make_chunks(body, manual_id, manual_title, category, category_name):
    """Build ~1,000-character chunks, packing section atoms without orphan headings."""
    sections = split_h2_sections(body)
    if not sections:
        sections = [("Overview", body.strip())] if body.strip() else []

    chunks = []
    pending_text = ""
    pending_headings = []

    def flush_pending():
        nonlocal pending_text, pending_headings
        if not pending_text.strip():
            pending_text, pending_headings = "", []
            return
        if len(pending_headings) <= 1:
            section_label = pending_headings[0] if pending_headings else "Overview"
        elif len(pending_headings) == 2:
            section_label = f"{pending_headings[0]} + {pending_headings[1]}"
        else:
            section_label = f"{pending_headings[0]} + {len(pending_headings) - 1} more"
        chunks.append({
            "manual_id": manual_id,
            "manual_title": manual_title,
            "category": category,
            "category_name": category_name,
            "section": section_label,
            "text": pending_text.strip(),
        })
        pending_text, pending_headings = "", []

    for heading, section_text in sections:
        if not section_text.strip():
            continue
        for atom in split_section_atoms(heading, section_text, MAX_CHUNK_CHARS):
            if not atom.strip():
                continue
            if len(atom) > MAX_CHUNK_CHARS:
                # Defensive fallback: hard-split an unexpected oversized atom.
                parts = split_long_text(atom, MAX_CHUNK_CHARS)
            else:
                parts = [atom]
            for piece in parts:
                if pending_text and len(pending_text) + 2 + len(piece) > MAX_CHUNK_CHARS:
                    flush_pending()
                pending_text = f"{pending_text}\n\n{piece}" if pending_text else piece
                if heading not in pending_headings:
                    pending_headings.append(heading)
    flush_pending()

    # Search keywords per chunk (frequency-based, no extra dependencies).
    for chunk in chunks:
        words = re.findall(r"[a-z][a-z0-9'-]{3,}", (chunk["manual_title"] + " " + chunk["section"] + " " + chunk["text"]).lower())
        counts = {}
        for word in words:
            word = word.strip("'-")
            if len(word) < 4 or word in STOPWORDS:
                continue
            counts[word] = counts.get(word, 0) + 1
        ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:10]
        chunk["keywords"] = [word for word, _ in ranked]
    return chunks


def discover_manual_files():
    """Walk knowledge-base and return sorted .md/.txt manual paths."""
    files = []
    skipped_index = 0
    for dirpath, dirnames, filenames in os.walk(KNOWLEDGE_BASE):
        dirnames[:] = sorted(d for d in dirnames if not d.startswith(".") and d != "raw")
        for filename in sorted(filenames):
            path = Path(dirpath) / filename
            if path.suffix.lower() not in MANUAL_SUFFIXES:
                continue
            if path.name.lower() == "readme.md":
                skipped_index += 1
                continue
            files.append(path)
    return files, skipped_index


def build_index():
    files, skipped_index = discover_manual_files()
    manuals = []
    all_chunks = []
    categories = {}
    updated_values = []
    guide_warnings = []

    for path in files:
        rel = path.relative_to(KNOWLEDGE_BASE)
        rel_display = str(rel).replace(os.sep, "/")
        try:
            raw = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as exc:
            print(f"Skipping unreadable file {path}: {exc}")
            continue
        meta, body = parse_frontmatter(raw)
        if not body.strip():
            guide_warnings.append(f"{rel_display}: skipped because the guide body is empty")
            continue
        title = extract_title(meta, body, path)
        folder = rel.parts[0] if len(rel.parts) > 1 else "general"
        meta_category = str(meta.get("category") or "").strip()
        category = meta_category or folder
        if not raw.startswith("---\n"):
            guide_warnings.append(f"{rel_display}: no frontmatter; using the heading as title and the folder as category")
        missing_fields = [key for key in ("title", "category", "updated", "confidence", "sources") if not meta.get(key)]
        if missing_fields and raw.startswith("---\n"):
            guide_warnings.append(f"{rel_display}: frontmatter is missing {', '.join(missing_fields)}")
        if meta_category and folder != "general" and meta_category != folder:
            guide_warnings.append(f"{rel_display}: category '{meta_category}' does not match folder '{folder}'")
        category_dir = KNOWLEDGE_BASE / folder
        category_name = category_name_for(folder, category_dir) if category_dir.is_dir() else CATEGORY_NAMES.get(category, category.replace("-", " ").title())
        manual_id = str(rel.with_suffix("")).replace(os.sep, "/")
        warnings = extract_warnings(meta, body)
        if not warnings:
            guide_warnings.append(f"{rel_display}: no Danger signs section or warnings found; the manual card will have no warning list")
        cleaned_body = clean_body(body, title)
        if not cleaned_body:
            guide_warnings.append(f"{rel_display}: skipped because the guide has no body text after the title")
            continue

        chunks = make_chunks(cleaned_body, manual_id, title, category, category_name)
        if not chunks:
            continue
        for index, chunk in enumerate(chunks, 1):
            chunk["id"] = f"{manual_id.replace('/', '-')}-c{index:02d}"
            chunk["chars"] = len(chunk["text"])

        sources = meta.get("sources")
        if not isinstance(sources, list):
            sources = [sources] if sources else []
        updated = str(meta.get("updated") or "").strip()
        if updated:
            updated_values.append(updated)
        manual = {
            "id": manual_id,
            "title": title,
            "category": category,
            "category_name": category_name,
            "updated": updated,
            "confidence": str(meta.get("confidence") or "").strip(),
            "path": "knowledge-base/" + str(rel).replace(os.sep, "/"),
            "warnings": warnings,
            "sources": [clean_inline(str(s)) for s in sources],
            "chunk_count": len(chunks),
        }
        manuals.append(manual)
        all_chunks.extend(chunks)

        cat = categories.setdefault(category, {
            "id": category.replace("/", "-"),
            "folder": category,
            "name": category_name,
            "description": category_description_for(category_dir) if category_dir.is_dir() else "",
            "guide_count": 0,
            "chunk_count": 0,
        })
        cat["guide_count"] += 1
        cat["chunk_count"] += len(chunks)

    manuals.sort(key=lambda m: (m["category"], m["id"]))
    category_list = [categories[key] for key in sorted(categories)]
    order = {m["id"]: i for i, m in enumerate(manuals)}
    all_chunks.sort(key=lambda c: (order.get(c["manual_id"], 0), c["id"]))

    lengths = [c["chars"] for c in all_chunks]
    avg_chars = int(round(sum(lengths) / len(lengths))) if lengths else 0
    max_chars = max(lengths) if lengths else 0
    index = {
        "title": "Offline Survival Brain — Survival Manual Index",
        "version": 1,
        "category_source": "knowledge-base",
        "updated": max(updated_values) if updated_values else "",
        "target_chunk_chars": TARGET_CHUNK_CHARS,
        "max_chunk_chars": MAX_CHUNK_CHARS,
        "avg_chunk_chars": avg_chars,
        "max_observed_chunk_chars": max_chars,
        "manual_count": len(manuals),
        "chunk_count": len(all_chunks),
        "categories": category_list,
        "manuals": manuals,
        "chunks": all_chunks,
    }
    return index, len(files), skipped_index, guide_warnings


def write_split_index(index):
    """Write a small manifest and one JSON file per category for low-memory mode."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    CATEGORY_DATA_DIR.mkdir(parents=True, exist_ok=True)
    for old in CATEGORY_DATA_DIR.glob("*.json"):
        old.unlink()

    manifest_categories = []
    for category in index["categories"]:
        file_rel = f"categories/{category['id']}.json"
        category_with_file = dict(category, file=file_rel)
        category["file"] = file_rel
        manifest_categories.append(category_with_file)
        manuals = [m for m in index["manuals"] if m["category"] == category["folder"]]
        chunks = [c for c in index["chunks"] if c["category"] == category["folder"]]
        payload = {
            "category": category_with_file,
            "updated": index["updated"],
            "manual_count": len(manuals),
            "chunk_count": len(chunks),
            "manuals": manuals,
            "chunks": chunks,
        }
        target = DATA_DIR / file_rel
        target.parent.mkdir(parents=True, exist_ok=True)
        with target.open("w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=1)
            fh.write("\n")

    manifest = {
        "title": index["title"],
        "version": index["version"],
        "updated": index["updated"],
        "manual_count": index["manual_count"],
        "chunk_count": index["chunk_count"],
        "categories": manifest_categories,
    }
    with MANIFEST_PATH.open("w", encoding="utf-8") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    total_bytes = MANIFEST_PATH.stat().st_size + sum(p.stat().st_size for p in CATEGORY_DATA_DIR.glob("*.json"))
    return len(manifest_categories), total_bytes


ZIP_DATE_TIME = (2026, 1, 1, 0, 0, 0)


def zip_write_file(archive, source, arcname):
    """Write one file with a fixed timestamp so rebuilds are byte-identical."""
    info = zipfile.ZipInfo.from_file(source, arcname)
    info.date_time = ZIP_DATE_TIME
    info.compress_type = zipfile.ZIP_DEFLATED
    archive.writestr(info, source.read_bytes())


def build_zip():
    """Refresh web-app-offline.zip from the current web-app/ folder."""
    tmp = ZIP_PATH.with_suffix(".zip.tmp")
    with zipfile.ZipFile(tmp, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(WEB_APP_DIR.rglob("*")):
            rel = path.relative_to(ROOT)
            parts = rel.parts
            if any(part.startswith(".") or part == "__pycache__" for part in parts):
                continue
            name = str(rel).replace(os.sep, "/")
            if path.is_dir():
                info = zipfile.ZipInfo(name + "/", date_time=ZIP_DATE_TIME)
                info.external_attr = (0o40755 << 16) | 0x10
                archive.writestr(info, "")
            elif path.is_file():
                zip_write_file(archive, path, name)
    tmp.replace(ZIP_PATH)
    return ZIP_PATH.stat().st_size


def main(argv=None):
    parser = argparse.ArgumentParser(description="Rebuild the PWA search index from knowledge-base/ guides.")
    parser.add_argument("--no-zip", action="store_true", help="do not refresh web-app-offline.zip")
    args = parser.parse_args(argv)

    if not KNOWLEDGE_BASE.is_dir():
        print(f"Knowledge base folder not found: {KNOWLEDGE_BASE}")
        return 1
    index, scanned, skipped_index, guide_warnings = build_index()
    if not index["manuals"]:
        print("No survival manuals found in knowledge-base/.")
        return 1
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_PATH.open("w", encoding="utf-8") as fh:
        json.dump(index, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    split_count, split_bytes = write_split_index(index)
    # Write the full index again after splitting so its categories include file paths.
    with OUTPUT_PATH.open("w", encoding="utf-8") as fh:
        json.dump(index, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print(f"Scanned {scanned} Markdown/text files in knowledge-base/ (skipped {skipped_index} index README files).")
    print(f"Manuals: {index['manual_count']} across {len(index['categories'])} categories")
    print(f"Chunks: {index['chunk_count']} (avg {index['avg_chunk_chars']} chars, max {index['max_observed_chunk_chars']} chars; target ~{TARGET_CHUNK_CHARS})")
    print(f"Wrote {OUTPUT_PATH.relative_to(ROOT)} ({OUTPUT_PATH.stat().st_size} bytes)")
    print(f"Wrote {MANIFEST_PATH.relative_to(ROOT)} and {split_count} category files ({split_bytes} bytes total) for low-memory mode")
    if guide_warnings:
        print(f"\n{len(guide_warnings)} guide warning(s):")
        for issue in guide_warnings:
            print(f"  - {issue}")
        print("Fix these if needed, then run the builder again.")
    else:
        print("Guide check passed: every guide has frontmatter and Danger signs/warnings.")
    if not args.no_zip and WEB_APP_DIR.is_dir():
        zip_size = build_zip()
        print(f"Refreshed {ZIP_PATH.relative_to(ROOT)} ({zip_size} bytes)")
    print("Next: open the PWA and search for your new or edited guide.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
