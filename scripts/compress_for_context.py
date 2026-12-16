#!/usr/bin/env python3
"""Compact field guides and PDFs into retrieval-sized JSONL chunks.

Features:
- Markdown guides: YAML frontmatter is read and kept as provenance. Tables are
  compacted (separator rows removed, whitespace collapsed).
- PDFs (optional, needs pypdf): uses pypdf's layout extraction, removes repeated
  running headers/footers and page-number lines, then chunks the text.
- Section-aware chunking with a target of about 2,000 estimated tokens and
  150-250 tokens of overlap when a section is too long. Estimate is 4 chars per
  token.
- Every chunk starts with provenance frontmatter so a model can cite it.

Examples:
    python scripts/compress_for_context.py
    python scripts/compress_for_context.py knowledge-base/01-medical-tccc
    python scripts/compress_for_context.py knowledge-base/raw/FM_21-76_Survival_1992.pdf
    python scripts/compress_for_context.py --max-tokens 2000 --overlap 200 --out desktop-server/index/chunks.jsonl
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_KB = ROOT / "knowledge-base"
DEFAULT_OUT = ROOT / "desktop-server" / "index" / "chunks.jsonl"
MANIFEST = Path(__file__).resolve().parent / "sources.json"
CHARS_PER_TOKEN = 4

PAGE_NUMBER_RE = re.compile(r"^\s*(?:page\s+)?\d{1,4}(?:\s*(?:of|/)\s*\d{1,4})?\s*$", re.I)
TABLE_SEP_RE = re.compile(r"^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$")
HEADING_RE = re.compile(r"^(#{1,6})\s+(.+?)\s*#*\s*$")


def estimate_tokens(text: str) -> int:
    return max(1, math.ceil(len(text) / CHARS_PER_TOKEN))


# ---------------------------------------------------------------------------
# Markdown handling
# ---------------------------------------------------------------------------

def parse_frontmatter(text: str) -> tuple[dict, str]:
    """Parse the small YAML subset used in this repo."""
    meta: dict = {}
    text = text.replace("\r\n", "\n")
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
        if line.startswith(("  - ", "- ")) and key is not None:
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


def compact_markdown(text: str) -> str:
    """Collapse table spacing, drop separator rows, and squeeze blank lines."""
    out: list[str] = []
    for line in text.splitlines():
        line = line.rstrip()
        if TABLE_SEP_RE.match(line):
            continue
        stripped = line.strip()
        if stripped.startswith("|") and stripped.endswith("|") and stripped.count("|") >= 2:
            cells = [re.sub(r"\s+", " ", c.strip()) for c in stripped.strip("|").split("|")]
            line = "| " + " | ".join(cells) + " |"
        out.append(line)
    result = "\n".join(out)
    result = re.sub(r"\n{3,}", "\n\n", result)
    return result.strip() + "\n"


def split_h2_sections(body: str) -> list[tuple[str, str]]:
    """Split Markdown into sections at level-2 headings (or level-1 if none)."""
    lines = body.splitlines()
    level = 2 if any(re.match(r"^##\s+", ln) for ln in lines) else 1
    marker = "#" * level + " "
    sections: list[tuple[str, list[str]]] = []
    current_title = ""
    current_lines: list[str] = []
    started = False
    for line in lines:
        m = HEADING_RE.match(line)
        if m and len(m.group(1)) == level:
            if started:
                sections.append((current_title, current_lines))
            current_title = m.group(2).strip()
            current_lines = [line]
            started = True
        else:
            if line.startswith(marker):
                # same-level heading without a space edge case; treat as heading
                if started:
                    sections.append((current_title, current_lines))
                current_title = line[len(marker):].strip()
                current_lines = [line]
                started = True
            else:
                current_lines.append(line)
    if started:
        sections.append((current_title, current_lines))
    elif any(ln.strip() for ln in lines):
        sections.append(("", lines))
    cleaned = [(title, "\n".join(ls).strip()) for title, ls in sections if "\n".join(ls).strip()]
    return cleaned


# ---------------------------------------------------------------------------
# Text splitting
# ---------------------------------------------------------------------------

def _split_oversized(unit: str, max_chars: int) -> list[str]:
    """Split one paragraph/unit into pieces no longer than max_chars."""
    unit = unit.strip()
    if len(unit) <= max_chars:
        return [unit] if unit else []
    pieces: list[str] = []
    sentences = re.split(r"(?<=[.!?])\s+|\n+", unit)
    current = ""
    for sent in sentences:
        sent = sent.strip()
        if not sent:
            continue
        if len(sent) > max_chars:
            if current:
                pieces.append(current)
                current = ""
            for i in range(0, len(sent), max_chars):
                pieces.append(sent[i:i + max_chars].strip())
            continue
        if current and len(current) + 1 + len(sent) > max_chars:
            pieces.append(current)
            current = sent
        else:
            current = f"{current} {sent}".strip()
    if current:
        pieces.append(current)
    return [p for p in pieces if p]


def split_long_text(text: str, max_tokens: int, overlap_tokens: int) -> list[str]:
    """Split long text on paragraph boundaries with a word-safe overlap tail."""
    max_chars = max_tokens * CHARS_PER_TOKEN
    overlap_chars = max(0, min(overlap_tokens * CHARS_PER_TOKEN, max_chars // 2))
    units: list[str] = []
    for para in re.split(r"\n\s*\n", text.strip()):
        para = para.strip()
        if para:
            units.extend(_split_oversized(para, max_chars))
    if not units:
        return []
    chunks: list[str] = []
    current = ""
    for unit in units:
        if not current:
            current = unit
        elif len(current) + 2 + len(unit) <= max_chars:
            current = current + "\n\n" + unit
        else:
            chunks.append(current)
            tail = ""
            if overlap_chars:
                tail = current[-overlap_chars:]
                cut = tail.find(" ")
                if 0 <= cut < len(tail) - 1:
                    tail = tail[cut + 1:]
                tail = tail.strip()
            current = (tail + "\n\n" + unit).strip() if tail else unit
    if current:
        chunks.append(current)
    return chunks


def group_sections(sections: list[tuple[str, str]], max_tokens: int, overlap_tokens: int) -> list[tuple[str, str]]:
    """Merge short sections up to max_tokens; split long sections with overlap."""
    groups: list[tuple[str, str]] = []
    pending_texts: list[str] = []
    pending_titles: list[str] = []
    pending_tokens = 0

    def flush_pending() -> None:
        nonlocal pending_texts, pending_titles, pending_tokens
        if not pending_texts:
            return
        title = pending_titles[0]
        if len(pending_titles) > 1:
            title = f"{pending_titles[0]} (+{len(pending_titles) - 1} more)"
        groups.append((title, "\n\n".join(pending_texts).strip()))
        pending_texts, pending_titles, pending_tokens = [], [], 0

    for title, text in sections:
        tokens = estimate_tokens(text)
        if tokens > max_tokens:
            flush_pending()
            for i, piece in enumerate(split_long_text(text, max_tokens, overlap_tokens), 1):
                label = title if i == 1 else f"{title} (part {i})"
                groups.append((label, piece))
            continue
        if pending_texts and pending_tokens + tokens > max_tokens:
            flush_pending()
        pending_texts.append(text)
        pending_titles.append(title or "Body")
        pending_tokens += tokens
    flush_pending()
    return groups


# ---------------------------------------------------------------------------
# PDF handling
# ---------------------------------------------------------------------------

def extract_pdf_pages(path: Path) -> list[str]:
    """Extract text page by page using pypdf layout mode when available."""
    try:
        from pypdf import PdfReader
    except ImportError as exc:  # pragma: no cover - depends on environment
        raise RuntimeError(
            "PDF support needs pypdf. Install it with: pip install -r desktop-server/requirements.txt"
        ) from exc
    reader = PdfReader(str(path))
    pages: list[str] = []
    for page in reader.pages:
        try:
            text = page.extract_text(extraction_mode="layout") or ""
        except TypeError:
            text = page.extract_text() or ""
        except Exception:
            text = page.extract_text() or ""
        text = text.replace("\r\n", "\n").replace("\r", "\n")
        lines = [re.sub(r"[ \t]+", " ", line).rstrip() for line in text.splitlines()]
        pages.append("\n".join(lines))
    return pages


def clean_pdf_pages(pages: list[str]) -> list[str]:
    """Remove page-number lines and repeated running headers/footers."""
    if not pages:
        return []

    def norm(line: str) -> str:
        return re.sub(r"\d+", "#", re.sub(r"\s+", " ", line.strip().lower()))

    # Count short non-empty lines that appear on many pages.
    counts: dict[str, int] = {}
    for page in pages:
        lines = [ln for ln in page.splitlines() if ln.strip()]
        edge = lines[:2] + lines[-2:]
        for candidate in {norm(ln) for ln in edge if len(ln.strip()) <= 100}:
            if candidate and not PAGE_NUMBER_RE.match(candidate):
                counts[candidate] = counts.get(candidate, 0) + 1

    threshold = max(2, int(len(pages) * 0.5))
    running = {k for k, v in counts.items() if v >= threshold and len(k) > 3}

    cleaned_pages: list[str] = []
    for page in pages:
        lines = page.splitlines()
        nonempty_idx = [i for i, ln in enumerate(lines) if ln.strip()]
        edge_idx = set(nonempty_idx[:2] + nonempty_idx[-2:])
        kept: list[str] = []
        for i, line in enumerate(lines):
            if not line.strip():
                kept.append("")
                continue
            if PAGE_NUMBER_RE.match(line):
                continue
            if i in edge_idx and norm(line) in running:
                continue
            kept.append(line)
        text = "\n".join(kept)
        text = re.sub(r"\n{3,}", "\n\n", text).strip()
        cleaned_pages.append(text)
    return cleaned_pages


def chunk_pdf(path: Path, max_tokens: int, overlap_tokens: int) -> list[tuple[str, str, int, int]]:
    """Return (section_label, text, first_page, last_page) for a PDF."""
    pages = clean_pdf_pages(extract_pdf_pages(path))
    max_chars = max_tokens * CHARS_PER_TOKEN
    overlap_chars = max(0, min(overlap_tokens * CHARS_PER_TOKEN, max_chars // 2))
    usable = [(i + 1, p) for i, p in enumerate(pages) if p.strip()]
    if not usable:
        return []

    results: list[tuple[str, str, int, int]] = []
    current = ""
    start_page = usable[0][0]
    end_page = start_page
    carry = ""

    def flush() -> None:
        nonlocal current, carry
        if current.strip():
            label = f"pages {start_page}-{end_page}" if start_page != end_page else f"page {start_page}"
            results.append((label, current.strip(), start_page, end_page))
        if overlap_chars and current:
            tail = current[-overlap_chars:]
            cut = tail.find(" ")
            if 0 <= cut < len(tail) - 1:
                tail = tail[cut + 1:]
            carry = tail.strip()
        else:
            carry = ""
        current = ""

    for page_no, text in usable:
        pieces = _split_oversized(text, max_chars) if len(text) > max_chars else [text]
        for piece in pieces:
            if not current:
                current = (carry + "\n\n" + piece).strip() if carry else piece
                start_page = page_no
                end_page = page_no
                continue
            if len(current) + 2 + len(piece) <= max_chars:
                current = current + "\n\n" + piece
                end_page = page_no
            else:
                flush()
                current = (carry + "\n\n" + piece).strip() if carry else piece
                start_page = page_no
                end_page = page_no
    flush()
    return results


# ---------------------------------------------------------------------------
# Record building
# ---------------------------------------------------------------------------

def provenance_header(meta: dict, rel_source: str, section: str, index: int, total: int) -> str:
    def clean(value: object) -> str:
        return re.sub(r"\s+", " ", str(value or "")).replace("---", "-").strip()

    return "\n".join([
        "---",
        f"title: {clean(meta.get('title'))}",
        f"section: {clean(section)}",
        f"source: {rel_source}",
        f"category: {clean(meta.get('category'))}",
        f"updated: {clean(meta.get('updated'))}",
        f"confidence: {clean(meta.get('confidence'))}",
        f"chunk: {index}/{total}",
        "---",
    ])


def make_record(meta: dict, rel_source: str, raw_chunks: list[tuple[str, str]], extra: dict | None = None) -> list[dict]:
    records: list[dict] = []
    total = len(raw_chunks)
    for index, (section, body) in enumerate(raw_chunks, 1):
        header = provenance_header(meta, rel_source, section, index, total)
        text = f"{header}\n\n{body.strip()}\n"
        rec = {
            "id": f"{rel_source}::{index}",
            "source": rel_source,
            "title": meta.get("title") or Path(rel_source).stem,
            "section": section,
            "category": meta.get("category") or "",
            "updated": str(meta.get("updated") or ""),
            "confidence": str(meta.get("confidence") or ""),
            "sources": meta.get("sources") if isinstance(meta.get("sources"), list) else [],
            "chunk": index,
            "chunks": total,
            "tokens": estimate_tokens(text),
            "chars": len(text),
            "text": text,
        }
        if extra:
            rec.update(extra)
        records.append(rec)
    return records


def process_markdown(path: Path, max_tokens: int, overlap_tokens: int) -> list[dict]:
    raw = path.read_text(encoding="utf-8")
    meta, body = parse_frontmatter(raw)
    body = compact_markdown(body)
    sections = split_h2_sections(body)
    raw_chunks = group_sections(sections, max_tokens, overlap_tokens)
    if not raw_chunks:
        return []
    if not meta.get("title"):
        first_heading = next((HEADING_RE.match(ln).group(2) for ln in body.splitlines() if HEADING_RE.match(ln)), None)
        meta["title"] = first_heading or path.stem
    try:
        rel_source = str(path.resolve().relative_to(ROOT)).replace("\\", "/")
    except ValueError:
        rel_source = path.name
    return make_record(meta, rel_source, raw_chunks)


def manifest_for_pdf(path: Path) -> dict:
    try:
        data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    for entry in data.get("sources", []):
        name = entry.get("filename")
        if name and Path(name).name == path.name:
            return entry
    return {}


def process_pdf(path: Path, max_tokens: int, overlap_tokens: int) -> list[dict]:
    entry = manifest_for_pdf(path)
    pages = chunk_pdf(path, max_tokens, overlap_tokens)
    meta = {
        "title": entry.get("title") or path.stem,
        "category": entry.get("category") or "raw",
        "updated": entry.get("date") or "",
        "confidence": "source-document",
        "sources": [entry.get("url")] if entry.get("url") else [],
    }
    raw_chunks = [(label, body) for label, body, _, _ in pages]
    extra = {
        "page_start": pages[0][2] if pages else None,
        "pdf": True,
    }
    records = make_record(meta, str(path.resolve().relative_to(ROOT)).replace("\\", "/") if path.resolve().is_relative_to(ROOT) else path.name, raw_chunks, extra)
    for rec, (_, _, first, last) in zip(records, pages):
        rec["page_start"] = first
        rec["page_end"] = last
    if entry.get("rights"):
        for rec in records:
            rec["rights"] = entry.get("rights")
            rec["notice"] = entry.get("notice", "")
    return records


def discover_inputs(paths: list[Path]) -> list[Path]:
    files: list[Path] = []
    if not paths:
        paths = [DEFAULT_KB]
    for p in paths:
        p = p.resolve()
        if p.is_dir():
            for child in sorted(p.rglob("*")):
                if not child.is_file():
                    continue
                if "raw" in child.parts and p == DEFAULT_KB.resolve():
                    continue
                if child.name == "README.md":
                    continue
                if child.suffix.lower() in {".md", ".pdf"}:
                    files.append(child)
        elif p.is_file():
            files.append(p)
        else:
            print(f"Warning: input not found: {p}", file=sys.stderr)
    # Deduplicate while preserving order.
    seen: set[Path] = set()
    unique: list[Path] = []
    for f in files:
        if f not in seen:
            seen.add(f)
            unique.append(f)
    return unique


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("paths", nargs="*", type=Path, help="Markdown files, PDFs, or folders (default: knowledge-base guides)")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="output JSONL file")
    parser.add_argument("--max-tokens", type=int, default=2000, help="target max tokens per chunk (default 2000)")
    parser.add_argument("--overlap", type=int, default=200, help="overlap tokens for split long sections (default 200, recommended 150-250)")
    args = parser.parse_args(argv)

    if args.max_tokens < 200:
        print("--max-tokens must be at least 200", file=sys.stderr)
        return 2
    if args.overlap < 0 or args.overlap >= args.max_tokens:
        print("--overlap must be >= 0 and less than --max-tokens", file=sys.stderr)
        return 2
    if not (150 <= args.overlap <= 250):
        print("Warning: overlap is normally 150-250 tokens.", file=sys.stderr)

    inputs = discover_inputs(args.paths)
    if not inputs:
        print("No input files found.", file=sys.stderr)
        return 1

    all_records: list[dict] = []
    failures = 0
    for path in inputs:
        try:
            if path.suffix.lower() == ".pdf":
                recs = process_pdf(path, args.max_tokens, args.overlap)
            elif path.suffix.lower() == ".md":
                recs = process_markdown(path, args.max_tokens, args.overlap)
            else:
                continue
            all_records.extend(recs)
            if recs:
                print(f"{path.name}: {len(recs)} chunk(s), max {max(r['tokens'] for r in recs)} est. tokens")
        except Exception as exc:
            failures += 1
            print(f"ERROR {path}: {exc}", file=sys.stderr)

    if not all_records:
        print("No chunks produced.", file=sys.stderr)
        return 1

    out_path = args.out.resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp = out_path.with_suffix(out_path.suffix + ".tmp")
    with tmp.open("w", encoding="utf-8") as fh:
        for rec in all_records:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")
    tmp.replace(out_path)

    tokens = [r["tokens"] for r in all_records]
    print(f"\nWrote {len(all_records)} chunk(s) from {len(inputs)} input(s) to {out_path}")
    print(f"Chunk tokens: min={min(tokens)}, avg={sum(tokens) / len(tokens):.0f}, max={max(tokens)}")
    print("Provenance frontmatter is embedded in each chunk; metadata is also in each JSONL record.")
    if failures:
        print(f"Finished with {failures} error(s).", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
