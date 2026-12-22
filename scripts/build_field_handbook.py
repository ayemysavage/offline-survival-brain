#!/usr/bin/env python3
"""Build field-handbook.html: a short, compact paper handbook of core guides.

Uses ONLY Python standard library modules. It selects 14 core life-safety guides
from the full library and prints them with a cover, contents, compact type, and
page breaks. Run after editing guides:

    python3 scripts/build_field_handbook.py

Open field-handbook.html in a browser and print it. Print double-sided if you
can, then fold and keep it with your first-aid kit. This is a companion to
print-master.html, which prints all guides.
"""

import html as html_lib
from pathlib import Path

import build_print_master as print_master

ROOT = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT / "field-handbook.html"

GUIDE_IDS = [
    "01-medical-tccc/01-bleeding-trauma",
    "01-medical-tccc/02-airway-cpr",
    "01-medical-tccc/05-seizures-stroke-low-blood-sugar",
    "01-medical-tccc/06-poisoning-overdose",
    "01-medical-tccc/03-environmental-burns",
    "01-medical-tccc/04-wounds-bites-austere",
    "14-weather-navigation/09-drowning-water-rescue",
    "02-water-sanitation/01-water-disinfection",
    "02-water-sanitation/03-sanitation-hygiene",
    "03-shelter-fire-cold/03-cold-heat-co",
    "04-food-foraging/01-food-safety-supply",
    "22-family-mind/01-child-health-illness",
    "09-long-term-health/09-medicine-label-rehydration-pain",
    "24-reference-tools/04-pocket-cards-first-5-minutes",
]

HANDBOOK_CSS = """
* { box-sizing: border-box; }
body { margin: 0; background: #e9e9e9; color: #111; font-family: Georgia, "Times New Roman", serif; line-height: 1.3; }
.topbar { position: sticky; top: 0; z-index: 5; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 14px; background: #111; color: #fff; font-family: Arial, sans-serif; font-size: 13px; }
.topbar button { padding: 7px 13px; border: 0; border-radius: 6px; background: #ffb000; color: #151000; font-weight: 700; font-size: 13px; cursor: pointer; }
.page { max-width: 820px; margin: 16px auto 50px; padding: 22px 28px; background: #fff; box-shadow: 0 4px 24px rgba(0,0,0,.2); }
.cover { break-after: page; page-break-after: always; min-height: 55vh; }
.cover h1 { font-size: 30px; margin: 0 0 8px; line-height: 1.1; }
.cover p { font-size: 13.5px; margin: 6px 0; }
.cover .safety { margin-top: 14px; padding: 10px 12px; border-left: 4px solid #a00; background: #fff3f3; font-size: 12.5px; }
.toc { break-after: page; page-break-after: always; }
.toc h2 { font-size: 20px; margin-top: 0; }
.toc ol { columns: 2; column-gap: 24px; padding-left: 22px; font-size: 11.5px; }
.toc li { break-inside: avoid; margin: 0 0 3px; }
.toc li span { color: #555; font-size: 10.5px; }
.guide { break-before: page; page-break-before: always; }
.guide-head { margin: 0 0 3px; font-family: Arial, sans-serif; font-size: 9px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: #333; }
.guide h1 { font-size: 20px; line-height: 1.12; margin: 0 0 4px; }
.meta { margin: 0 0 9px; font-family: Arial, sans-serif; font-size: 9.5px; color: #333; }
.guide h2 { font-size: 13.5px; margin: 13px 0 4px; padding-bottom: 2px; border-bottom: 1px solid #444; break-after: avoid; }
.guide h3 { font-size: 12px; margin: 10px 0 3px; break-after: avoid; }
.guide h4 { font-size: 11px; margin: 9px 0 3px; break-after: avoid; }
.guide p { margin: 4px 0; font-size: 10pt; line-height: 1.28; }
.guide ul, .guide ol { margin: 4px 0; padding-left: 19px; }
.guide li { margin: 2px 0; font-size: 10pt; line-height: 1.27; }
.guide strong { font-weight: 700; }
.guide code { font-family: "Courier New", monospace; font-size: 9pt; background: #f1f1f1; padding: 0 2px; border-radius: 2px; }
.table-wrap { overflow-x: auto; margin: 6px 0; }
.guide table { width: 100%; border-collapse: collapse; font-size: 8.8pt; line-height: 1.22; }
.guide th, .guide td { border: 1px solid #888; padding: 3px 5px; text-align: left; vertical-align: top; }
.guide th { background: #eee; }
.guide pre { padding: 7px; border: 1px solid #bbb; background: #f5f5f5; white-space: pre-wrap; word-break: break-word; font-family: "Courier New", monospace; font-size: 8.8pt; line-height: 1.25; break-inside: avoid; }
.guide pre code { background: none; padding: 0; font-size: 8.8pt; }
.guide a { color: #111; text-decoration: none; border-bottom: 1px dotted #777; }
.sources { margin: 11px 0 0; padding-top: 5px; border-top: 1px solid #999; font-family: Arial, sans-serif; font-size: 8.8pt; color: #333; }
@page { size: auto; margin: 12mm 12mm 14mm; }
@media print {
  body { background: #fff; }
  .topbar { display: none !important; }
  .page { max-width: none; margin: 0; padding: 0; box-shadow: none; }
  .guide a { border-bottom: 0; }
  .table-wrap { overflow: visible; }
}
@media (max-width: 700px) {
  .page { margin: 0; padding: 16px 14px 36px; }
  .toc ol { columns: 1; }
}
"""


def build_html(guides, full_total):
    guide_numbers = {guide["id"]: position + 1 for position, guide in enumerate(guides)}
    total = len(guides)
    reviewed = max((guide["updated"] for guide in guides if guide["updated"]), default="")
    toc_items = "\n".join(
        f'<li value="{position + 1}"><a href="#guide-{position + 1}">{html_lib.escape(guide["title"])}</a> '
        f'<span>— {html_lib.escape(guide["category_name"])}</span></li>'
        for position, guide in enumerate(guides)
    )
    guide_html = []
    for position, guide in enumerate(guides, 1):
        sources = ""
        if guide["sources"]:
            sources = (
                '<p class="sources"><strong>Sources:</strong> '
                + "; ".join(html_lib.escape(item) for item in guide["sources"])
                + "</p>"
            )
        meta_bits = [f"Reviewed {html_lib.escape(guide['updated'])}" if guide["updated"] else "Review date not set"]
        if guide["confidence"]:
            meta_bits.append(f"Confidence: {html_lib.escape(guide['confidence'])}")
        body_html = print_master.render_markdown(guide["body"], guide_numbers)
        guide_html.append(
            f'<article class="guide" id="guide-{position}">\n'
            f'<p class="guide-head">Field handbook guide {position} of {total} · '
            f'{html_lib.escape(guide["category_name"])}</p>\n'
            f'<h1>{html_lib.escape(guide["title"])}</h1>\n'
            f'<p class="meta">{" · ".join(meta_bits)}</p>\n'
            f"{body_html}\n{sources}\n</article>"
        )
    word_count = sum(len(guide["body"].split()) for guide in guides)
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Offline Survival Brain — Core Field Handbook</title>
<style>{HANDBOOK_CSS}</style>
</head>
<body>
<div class="topbar">
  <span>Offline Survival Brain — Core Field Handbook · {total} guides · about {word_count:,} words</span>
  <button type="button" onclick="window.print()">Print handbook</button>
</div>
<div class="page">
<section class="cover">
  <h1>Offline Survival Brain<br>Core Field Handbook</h1>
  <p>{total} essential guides from the full {full_total}-guide library. Library review date
  {html_lib.escape(reviewed)}.</p>
  <p>A short paper companion for the first hours and first weeks. It prints double-sided on A4 or
  US Letter paper. Keep it with your first-aid kit and water supplies.</p>
  <p>For every topic and printable cards, use <code>print-master.html</code> or the offline app.</p>
  <div class="safety"><strong>Safety warning.</strong> This is an educational backup tool. It
  assumes no outside help is coming and no way to call anyone. Field guides contain simplified
  summaries. Use local knowledge where you have it. Never eat a wild plant or mushroom unless a
  local expert confirms it. Never guess doses, measurements, or treatments. Check local laws and
  hazards.</div>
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
    all_guides = print_master.load_guides()
    if not all_guides:
        print("No guides found in knowledge-base/.")
        return 1
    by_id = {guide["id"]: guide for guide in all_guides}
    missing = [guide_id for guide_id in GUIDE_IDS if guide_id not in by_id]
    if missing:
        print("Missing handbook guides:")
        for guide_id in missing:
            print(f"  - {guide_id}")
        return 1
    guides = [by_id[guide_id] for guide_id in GUIDE_IDS]
    html = build_html(guides, len(all_guides))
    OUTPUT_PATH.write_text(html, encoding="utf-8")
    word_count = sum(len(guide["body"].split()) for guide in guides)
    print(f"Wrote {OUTPUT_PATH.relative_to(ROOT)} ({OUTPUT_PATH.stat().st_size} bytes).")
    print(f"Included {len(guides)} of {len(all_guides)} guides, about {word_count:,} words, with compact print styles.")
    print("Open field-handbook.html and use the Print handbook button.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
