#!/usr/bin/env python3
"""Build print-master.html: a self-contained, numbered paper edition of every
guide with a table of contents and page-break-ready print styles.

Uses ONLY Python standard library modules. Run:

    python3 scripts/build_print_master.py

Open print-master.html in a browser and print it. Turn on headers and footers
in the browser print box to add page numbers. Every guide also prints its own
guide number (for example "Guide 17 of 173").
"""

import datetime
import html as html_lib
import re
from pathlib import Path

import build_survival_index as builder

ROOT = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT / "print-master.html"


def inline_markdown(text, guide_numbers):
    html = html_lib.escape(str(text or ""))

    def replace_link(match):
        label, href = match.group(1), match.group(2)
        base = href.split("#")[0]
        if base.endswith((".md", ".txt")):
            guide_id = base[3:] if base.startswith("../") else base
            guide_id = guide_id.lstrip("./")
            guide_id = guide_id[len("knowledge-base/"):] if guide_id.startswith("knowledge-base/") else guide_id
            guide_id = re.sub(r"\.(md|txt)$", "", guide_id)
            number = guide_numbers.get(guide_id)
            if number:
                return f'<a href="#guide-{number}">{label}</a>'
            return label
        if href.startswith(("http://", "https://")):
            return f'<a href="{href}">{label}</a>'
        return match.group(0)

    html = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", replace_link, html)
    html = re.sub(r"`([^`]+)`", r"<code>\1</code>", html)
    html = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", html)
    html = re.sub(r"__([^_]+)__", r"<strong>\1</strong>", html)
    html = re.sub(r"(^|[\s(])\*([^*\n]+)\*", r"\1<em>\2</em>", html)
    return html


def render_markdown(markdown, guide_numbers):
    lines = str(markdown or "").replace("\r\n", "\n").split("\n")
    out = []
    paragraph = []
    list_type = None
    list_items = []
    ordered_start = None
    table_rows = []
    in_code = False
    code_lines = []

    def flush_paragraph():
        nonlocal paragraph
        if paragraph:
            out.append("<p>" + inline_markdown(" ".join(paragraph), guide_numbers) + "</p>")
            paragraph = []

    def flush_list():
        nonlocal list_type, list_items, ordered_start
        if list_type and list_items:
            start_attr = f' start="{ordered_start}"' if list_type == "ol" and ordered_start and ordered_start != 1 else ""
            items_html = "".join(f"<li>{inline_markdown(item, guide_numbers)}</li>" for item in list_items)
            out.append(f"<{list_type}{start_attr}>{items_html}</{list_type}>")
        list_type = None
        list_items = []
        ordered_start = None

    def flush_table():
        nonlocal table_rows
        if not table_rows:
            return
        rows = [row for row in table_rows if not re.match(r"^\s*\|?[\s:|-]+\|?\s*$", row)]
        parsed = [[cell.strip() for cell in row.strip().strip("|").split("|")] for row in rows]
        if parsed:
            html = '<div class="table-wrap"><table>'
            if len(parsed) > 1:
                html += "<thead><tr>" + "".join(f"<th>{inline_markdown(cell, guide_numbers)}</th>" for cell in parsed[0]) + "</tr></thead>"
                html += "<tbody>" + "".join("<tr>" + "".join(f"<td>{inline_markdown(cell, guide_numbers)}</td>" for cell in row) + "</tr>" for row in parsed[1:]) + "</tbody>"
            else:
                html += "<tbody>" + "".join("<tr>" + "".join(f"<td>{inline_markdown(cell, guide_numbers)}</td>" for cell in row) + "</tr>" for row in parsed) + "</tbody>"
            html += "</table></div>"
            out.append(html)
        table_rows = []

    for raw_line in lines:
        line = raw_line.rstrip()
        trimmed = line.strip()
        if in_code:
            if trimmed.startswith("```"):
                out.append("<pre><code>" + html_lib.escape("\n".join(code_lines)) + "</code></pre>")
                in_code = False
                code_lines = []
            else:
                code_lines.append(raw_line)
            continue
        if trimmed.startswith("```"):
            flush_paragraph()
            flush_list()
            flush_table()
            in_code = True
            code_lines = []
            continue
        if not trimmed:
            flush_paragraph()
            flush_list()
            flush_table()
            continue
        if re.match(r"^\s*\|.*\|\s*$", line):
            flush_paragraph()
            flush_list()
            table_rows.append(trimmed)
            continue
        if table_rows:
            flush_table()
        if re.match(r"^([-*_])\1{2,}$", trimmed):
            flush_paragraph()
            flush_list()
            continue
        heading = re.match(r"^(#{1,6})\s+(.+)$", trimmed)
        if heading:
            flush_paragraph()
            flush_list()
            level = min(6, max(2, len(heading.group(1))))
            out.append(f"<h{level}>{inline_markdown(heading.group(2), guide_numbers)}</h{level}>")
            continue
        unordered = re.match(r"^[-*]\s+(.+)$", trimmed)
        if unordered:
            flush_paragraph()
            if list_type != "ul":
                flush_list()
                list_type = "ul"
            item = unordered.group(1)
            if item.startswith("[ ] "):
                item = "☐ " + item[4:]
            elif item.startswith("[x] ") or item.startswith("[X] "):
                item = "☑ " + item[4:]
            list_items.append(item)
            continue
        ordered = re.match(r"^(\d+)[.)]\s+(.+)$", trimmed)
        if ordered:
            flush_paragraph()
            if list_type != "ol":
                flush_list()
                list_type = "ol"
                ordered_start = int(ordered.group(1))
            list_items.append(ordered.group(2))
            continue
        if list_type and list_items:
            list_items[-1] += " " + trimmed
            continue
        paragraph.append(trimmed)

    if in_code:
        out.append("<pre><code>" + html_lib.escape("\n".join(code_lines)) + "</code></pre>")
    flush_paragraph()
    flush_list()
    flush_table()
    return "\n".join(out)


def load_guides():
    files, _ = builder.discover_manual_files()
    guides = []
    for path in files:
        raw = path.read_text(encoding="utf-8")
        meta, body = builder.parse_frontmatter(raw)
        title = builder.extract_title(meta, body, path)
        rel = path.relative_to(builder.KNOWLEDGE_BASE)
        folder = rel.parts[0] if len(rel.parts) > 1 else "general"
        category = str(meta.get("category") or folder).strip() or folder
        category_dir = builder.KNOWLEDGE_BASE / folder
        category_name = builder.category_name_for(folder, category_dir) if category_dir.is_dir() else category
        cleaned = builder.clean_body(body, title)
        sources = meta.get("sources")
        if not isinstance(sources, list):
            sources = [sources] if sources else []
        guides.append({
            "id": rel.with_suffix("").as_posix(),
            "folder": folder,
            "category": category,
            "category_name": category_name,
            "title": title,
            "updated": str(meta.get("updated") or "").strip(),
            "confidence": str(meta.get("confidence") or "").strip(),
            "sources": [builder.clean_inline(str(item)) for item in sources],
            "body": cleaned,
            "raw": raw,
        })
    guides.sort(key=lambda item: (item["folder"], item["id"]))
    return guides


PRINT_CSS = """
* { box-sizing: border-box; }
body { margin: 0; background: #e9e9e9; color: #111; font-family: Georgia, "Times New Roman", serif; line-height: 1.42; }
.topbar { position: sticky; top: 0; z-index: 5; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 16px; background: #111; color: #fff; font-family: Arial, sans-serif; font-size: 14px; }
.topbar button { padding: 8px 14px; border: 0; border-radius: 6px; background: #ffb000; color: #151000; font-weight: 700; font-size: 14px; cursor: pointer; }
.page { max-width: 860px; margin: 20px auto 60px; padding: 28px 34px; background: #fff; box-shadow: 0 4px 24px rgba(0,0,0,.2); }
.cover h1 { font-size: 34px; margin: 0 0 8px; line-height: 1.12; }
.cover p { font-size: 15px; margin: 6px 0; }
.cover .safety { margin-top: 18px; padding: 12px 14px; border-left: 4px solid #a00; background: #fff3f3; font-size: 14px; }
.cover { break-after: page; page-break-after: always; min-height: 60vh; }
.toc { break-after: page; page-break-after: always; }
.toc h2 { font-size: 24px; margin-top: 0; }
.toc ol { columns: 2; column-gap: 32px; padding-left: 24px; font-size: 13px; }
.toc li { break-inside: avoid; margin: 0 0 4px; }
.toc li span { color: #555; font-size: 12px; }
.guide { break-before: page; page-break-before: always; }
.guide-head { margin: 0 0 6px; font-family: Arial, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: #333; }
.guide h1 { font-size: 27px; line-height: 1.15; margin: 0 0 6px; }
.meta { margin: 0 0 16px; font-family: Arial, sans-serif; font-size: 12px; color: #333; }
.guide h2 { font-size: 18px; margin: 22px 0 6px; padding-bottom: 3px; border-bottom: 1px solid #444; break-after: avoid; }
.guide h3 { font-size: 15px; margin: 16px 0 5px; break-after: avoid; }
.guide h4 { font-size: 14px; margin: 14px 0 4px; break-after: avoid; }
.guide p { margin: 8px 0; font-size: 14px; }
.guide ul, .guide ol { margin: 8px 0; padding-left: 24px; }
.guide li { margin: 4px 0; font-size: 14px; }
.guide strong { font-weight: 700; }
.guide code { font-family: "Courier New", monospace; font-size: 12.5px; background: #f1f1f1; padding: 1px 3px; border-radius: 3px; }
.table-wrap { overflow-x: auto; margin: 10px 0; }
.guide table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.guide th, .guide td { border: 1px solid #888; padding: 5px 7px; text-align: left; vertical-align: top; }
.guide th { background: #eee; }
.guide pre { padding: 10px; border: 1px solid #bbb; background: #f5f5f5; white-space: pre-wrap; word-break: break-word; font-family: "Courier New", monospace; font-size: 12px; line-height: 1.38; break-inside: avoid; }
.guide pre code { background: none; padding: 0; font-size: 12px; }
.guide a { color: #111; text-decoration: none; border-bottom: 1px dotted #777; }
.sources { margin: 20px 0 0; padding-top: 8px; border-top: 1px solid #999; font-family: Arial, sans-serif; font-size: 11.5px; color: #333; }
@page { size: auto; margin: 15mm 14mm 17mm; }
@media print {
  body { background: #fff; }
  .topbar { display: none !important; }
  .page { max-width: none; margin: 0; padding: 0; box-shadow: none; }
  .guide a { border-bottom: 0; }
  .table-wrap { overflow: visible; }
}
@media (max-width: 700px) {
  .page { margin: 0; padding: 18px 16px 40px; }
  .toc ol { columns: 1; }
}
"""


def build_html(guides):
    guide_numbers = {guide["id"]: position + 1 for position, guide in enumerate(guides)}
    total = len(guides)
    reviewed = max((guide["updated"] for guide in guides if guide["updated"]), default="")
    generated = datetime.date.today().isoformat()
    category_counts = {}
    for guide in guides:
        category_counts[guide["category_name"]] = category_counts.get(guide["category_name"], 0) + 1

    toc_items = "\n".join(
        f'<li value="{position + 1}"><a href="#guide-{position + 1}">{html_lib.escape(guide["title"])}</a> '
        f'<span>— {html_lib.escape(guide["category_name"])}</span></li>'
        for position, guide in enumerate(guides)
    )
    guide_html = []
    for position, guide in enumerate(guides, 1):
        sources = ""
        if guide["sources"]:
            sources = '<p class="sources"><strong>Sources:</strong> ' + "; ".join(html_lib.escape(item) for item in guide["sources"]) + "</p>"
        meta_bits = [f"Reviewed {html_lib.escape(guide['updated'])}" if guide["updated"] else "Review date not set"]
        if guide["confidence"]:
            meta_bits.append(f"Confidence: {html_lib.escape(guide['confidence'])}")
        if guide["sources"]:
            meta_bits.append(f"{len(guide['sources'])} source" + ("" if len(guide["sources"]) == 1 else "s"))
        body_html = render_markdown(guide["body"], guide_numbers)
        guide_html.append(
            f'<article class="guide" id="guide-{position}">\n'
            f'<p class="guide-head">Guide {position} of {total} · {html_lib.escape(guide["category_name"])}</p>\n'
            f'<h1>{html_lib.escape(guide["title"])}</h1>\n'
            f'<p class="meta">{" · ".join(meta_bits)}</p>\n'
            f"{body_html}\n{sources}\n</article>"
        )

    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Offline Survival Brain — Print Master</title>
<style>{PRINT_CSS}</style>
</head>
<body>
<div class="topbar">
  <span>Offline Survival Brain — Print Master · {total} guides · {len(category_counts)} categories</span>
  <button type="button" onclick="window.print()">Print this book</button>
</div>
<div class="page">
<section class="cover">
  <h1>Offline Survival Brain<br>Full Field Book</h1>
  <p>{total} original guides in {len(category_counts)} categories. Reviewed {html_lib.escape(reviewed)}. Generated {generated}.</p>
  <p>This paper edition prints each guide on a new page with a guide number. A table of contents follows the cover.</p>
  <p>Turn on headers and footers in your browser print box to add page numbers.</p>
  <div class="safety"><strong>Safety warning.</strong> This is an educational backup tool. It assumes no outside help is coming and no way to call anyone. Field guides contain simplified summaries. Use local knowledge where you have it. Never eat a wild plant or mushroom unless a local expert confirms it. Never guess doses, measurements, or treatments. Check local laws and hazards.</div>
  <p>No AI, no accounts, no network. Everything in this file is text.</p>
</section>
<section class="toc">
  <h2>Contents</h2>
  <ol>
{toc_items}
  </ol>
</section>
{"".join(guide_html)}
</div>
</body>
</html>
"""


def main():
    guides = load_guides()
    if not guides:
        print("No guides found in knowledge-base/.")
        return 1
    html = build_html(guides)
    OUTPUT_PATH.write_text(html, encoding="utf-8")
    print(f"Wrote {OUTPUT_PATH.relative_to(ROOT)} ({OUTPUT_PATH.stat().st_size} bytes).")
    print(f"Included {len(guides)} numbered guides with table of contents and print styles.")
    print("Open print-master.html and use the Print this book button.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
