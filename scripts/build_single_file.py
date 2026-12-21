#!/usr/bin/env python3
"""Build offline-survival-brain.html: one HTML file with the app, styles, icons,
and full search index inside it. Works from a USB drive or SD card by opening
the file in a browser; no server, network, or service worker is needed.

Uses ONLY Python standard library modules. Run after
scripts/build_survival_index.py:

    python3 scripts/build_single_file.py
"""

import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB_APP = ROOT / "web-app"
INDEX_PATH = WEB_APP / "data" / "survival-index.json"
OUTPUT_PATH = ROOT / "offline-survival-brain.html"


def data_uri_png(path):
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def safe_script_text(text):
    return text.replace("</script", "<\\/script").replace("</SCRIPT", "<\\/SCRIPT")


def main():
    if not INDEX_PATH.exists():
        print("Missing web-app/data/survival-index.json. Run scripts/build_survival_index.py first.")
        return 1
    index = json.loads(INDEX_PATH.read_text(encoding="utf-8"))
    html = (WEB_APP / "index.html").read_text(encoding="utf-8")
    css = (WEB_APP / "styles.css").read_text(encoding="utf-8")
    js = (WEB_APP / "app.js").read_text(encoding="utf-8")
    icon192 = data_uri_png(WEB_APP / "icon-192.png")
    icon512 = data_uri_png(WEB_APP / "icon-512.png")
    index_json = json.dumps(index, ensure_ascii=False, separators=(",", ":"))
    index_json = index_json.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")

    replacements = [
        ('<link rel="manifest" href="./manifest.json">\n  ', ""),
        ('<link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png">',
         f'<link rel="icon" type="image/png" sizes="192x192" href="{icon192}">'),
        ('<link rel="apple-touch-icon" href="./icon-192.png">',
         f'<link rel="apple-touch-icon" href="{icon192}">'),
        ('<link rel="stylesheet" href="./styles.css">',
         f"<style>\n{css}\n  </style>"),
        ('src="./icon-192.png"', f'src="{icon192}"'),
        ('<script type="module" src="./app.js"></script>',
         f'<script>window.__OSB_INLINE_INDEX__ = {index_json}; window.__OSB_SINGLE_FILE__ = true;</script>\n'
         f'  <script>\n{safe_script_text(js)}\n  </script>'),
    ]
    for old, new in replacements:
        if old not in html:
            print(f"Could not find expected markup in index.html: {old[:70]}")
            return 1
        html = html.replace(old, new, 1)
    # Keep an unused reference to the 512 icon out of the HTML; it stays in the web app.
    _ = icon512
    html = html.replace("<head>", "<!-- Offline Survival Brain single-file copy. Everything is inside this file. -->\n<head>", 1)
    OUTPUT_PATH.write_text(html, encoding="utf-8")
    print(f"Wrote {OUTPUT_PATH.relative_to(ROOT)} ({OUTPUT_PATH.stat().st_size} bytes).")
    print(f"Included {index.get('manual_count', 0)} guides, {index.get('chunk_count', 0)} chunks, CSS, JS, and icons.")
    print("Open the file by double-clicking it. No server is needed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
