#!/usr/bin/env python3
"""Readability pass for the guides: wrap very long prose lines and split long
paragraphs into short ones. Skips frontmatter, headings, tables, and fenced
code blocks so forms, tables, and data stay exact.

Uses ONLY Python standard library modules. Safe to run again.

    python3 scripts/readability_pass.py
    python3 scripts/readability_pass.py --max-width 100 --max-sentences 4
"""

import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KNOWLEDGE_BASE = ROOT / "knowledge-base"
TEXT_SUFFIXES = {".md", ".txt"}
LIST_RE = re.compile(r"^(\s*)((?:[-*+]|\d+[.)])\s+)(.*)$")
FENCE_RE = re.compile(r"^\s*(`{3,}|~{3,})")
INLINE_TOKEN_RE = re.compile(r"`[^`]+`|\[[^\]]+\]\([^)]+\)|\S+")
SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9\"'(])")


def wrap_text(text, width, first_prefix="", next_prefix=""):
    tokens = INLINE_TOKEN_RE.findall(text.strip())
    if not tokens:
        return []
    lines = []
    current = first_prefix
    prefix_len = len(next_prefix)
    for token in tokens:
        if current.strip() and len(current) + 1 + len(token) > width and len(current) > len(first_prefix if not lines else next_prefix):
            lines.append(current.rstrip())
            current = next_prefix + token
        else:
            if current.strip() == "" or current.endswith(" "):
                current += token
            else:
                current += " " + token
        if len(current) > width and len(token) > width - prefix_len:
            # A single long token (for example a long link) gets its own line.
            lines.append(current.rstrip())
            current = next_prefix
    if current.strip():
        lines.append(current.rstrip())
    return lines


def split_long_paragraph(text, max_sentences):
    sentences = [part.strip() for part in SENTENCE_SPLIT_RE.split(text.strip()) if part.strip()]
    if len(sentences) <= max_sentences:
        return [text.strip()]
    groups = []
    for index in range(0, len(sentences), max_sentences):
        groups.append(" ".join(sentences[index:index + max_sentences]))
    return groups


def process_file(path, max_width, max_sentences):
    original = path.read_text(encoding="utf-8")
    lines = original.split("\n")
    out = []
    index = 0
    frontmatter_done = False
    if lines and lines[0].strip() == "---":
        out.append(lines[0])
        index = 1
        while index < len(lines):
            out.append(lines[index])
            if lines[index].strip() == "---":
                index += 1
                break
            index += 1
        frontmatter_done = True
    in_fence = False
    fence_char = ""
    changed = False

    while index < len(lines):
        raw = lines[index]
        stripped = raw.strip()
        fence_match = FENCE_RE.match(stripped)
        if in_fence:
            out.append(raw)
            if fence_match and stripped.startswith(fence_char):
                in_fence = False
            index += 1
            continue
        if fence_match:
            in_fence = True
            fence_char = fence_match.group(1)[0]
            out.append(raw)
            index += 1
            continue
        if not stripped:
            out.append(raw)
            index += 1
            continue
        if stripped.startswith(("#", "|", ">")) or re.match(r"^([-*_])\1{2,}$", stripped):
            out.append(raw)
            index += 1
            continue

        list_match = LIST_RE.match(raw)
        if list_match:
            indent, prefix, first_text = list_match.groups()
            parts = [first_text.rstrip()]
            raw_item = [raw]
            index += 1
            while index < len(lines):
                nxt = lines[index]
                if not nxt.strip() or LIST_RE.match(nxt) or FENCE_RE.match(nxt.strip()):
                    break
                if nxt[:1] in (" ", "\t"):
                    parts.append(nxt.strip())
                    raw_item.append(nxt)
                    index += 1
                else:
                    break
            long_line = any(len(line.rstrip()) > max_width for line in raw_item)
            if not long_line and len(" ".join(parts)) + len(indent + prefix) <= max_width:
                out.extend(raw_item)
                continue
            text = " ".join(parts)
            wrapped = wrap_text(text, max_width, indent + prefix, indent + " " * len(prefix))
            if wrapped != raw_item:
                changed = True
            out.extend(wrapped)
            continue

        # Gather wrapped prose paragraph lines.
        raw_paragraph = [raw]
        paragraph = [stripped]
        index += 1
        while index < len(lines):
            nxt = lines[index]
            if not nxt.strip():
                break
            if nxt[:1] in (" ", "\t") or LIST_RE.match(nxt) or FENCE_RE.match(nxt.strip()):
                break
            if nxt.strip().startswith(("#", "|", ">")):
                break
            raw_paragraph.append(nxt)
            paragraph.append(nxt.strip())
            index += 1
        text = " ".join(paragraph)
        sentence_count = len(re.findall(r"[.!?]+(?=\s|$)", text))
        needs_split = sentence_count > max_sentences or len(text) > 700
        needs_wrap = any(len(line.rstrip()) > max_width for line in raw_paragraph)
        if not needs_split and not needs_wrap:
            out.extend(raw_paragraph)
            continue
        groups = split_long_paragraph(text, max_sentences) if needs_split else [text]
        new_lines = []
        for group_index, group in enumerate(groups):
            if len(group) > max_width:
                new_lines.extend(wrap_text(group, max_width))
            else:
                new_lines.append(group)
            if group_index < len(groups) - 1:
                new_lines.append("")
        if new_lines != raw_paragraph:
            changed = True
        out.extend(new_lines)

    updated = "\n".join(out)
    if updated != original:
        path.write_text(updated, encoding="utf-8")
        return True
    return False


def main(argv=None):
    parser = argparse.ArgumentParser(description="Wrap long prose lines and split long paragraphs in guides.")
    parser.add_argument("--max-width", type=int, default=100)
    parser.add_argument("--max-sentences", type=int, default=4)
    args = parser.parse_args(argv)
    files = []
    for path in sorted(KNOWLEDGE_BASE.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES or path.name.lower() == "readme.md":
            continue
        if "raw" in path.relative_to(KNOWLEDGE_BASE).parts or path.name.startswith("."):
            continue
        files.append(path)
    changed = 0
    for path in files:
        if process_file(path, args.max_width, args.max_sentences):
            changed += 1
    print(f"Readability pass updated {changed} of {len(files)} guides.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
