#!/usr/bin/env python3
"""Fetch permitted public manuals for local offline use.

The allowlist lives in scripts/sources.json. Only sources that are marked
downloadable and have public-domain, credit-required, or permitted-with-notice
rights are downloaded. Link-only and restricted sources are never fetched.

Downloaded files go to knowledge-base/raw/ (ignored by git). SHA-256 checksums
are recorded in knowledge-base/raw/checksums.json and checked on later runs.

Examples:
    python scripts/fetch_public_manuals.py
    python scripts/fetch_public_manuals.py --all
    python scripts/fetch_public_manuals.py --id fm21-76-1992 --id tc21-3-2025
    python scripts/fetch_public_manuals.py --verify
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = Path(__file__).resolve().parent / "sources.json"
DEFAULT_OUT = ROOT / "knowledge-base" / "raw"
ALLOWED_RIGHTS = {"public-domain", "cc0", "credit-required", "permitted-with-notice"}
USER_AGENT = "offline-survival-brain/1.0 (local offline archive; fetch script)"
CHUNK = 1 << 16


def load_sources() -> list[dict]:
    with MANIFEST.open("r", encoding="utf-8") as fh:
        data = json.load(fh)
    sources = data.get("sources", [])
    if not isinstance(sources, list):
        raise SystemExit("sources.json: 'sources' must be a list")
    return sources


def safe_filename(entry: dict) -> str:
    name = entry.get("filename") or (entry["id"] + ".pdf")
    name = Path(str(name)).name
    if not name or name in {".", ".."}:
        raise ValueError("unsafe filename in manifest")
    return name


def check_url(url: str) -> None:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme not in {"https", "http"} or not parsed.netloc:
        raise ValueError(f"bad URL: {url!r}")


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        while True:
            block = fh.read(CHUNK)
            if not block:
                break
            digest.update(block)
    return digest.hexdigest()


def load_checksums(out_dir: Path) -> dict[str, str]:
    path = out_dir / "checksums.json"
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    return data if isinstance(data, dict) else {}


def save_checksums(out_dir: Path, checksums: dict[str, str]) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / "checksums.json"
    path.write_text(json.dumps(checksums, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def download(entry: dict, out_dir: Path, force: bool, checksums: dict[str, str]) -> str:
    """Download one entry. Returns a status word: downloaded, skipped, verified, failed."""
    sid = entry["id"]
    url = entry.get("download_url") or entry.get("url", "")
    try:
        check_url(url)
        filename = safe_filename(entry)
    except ValueError as exc:
        print(f"  ERROR {sid}: {exc}")
        return "failed"

    if not entry.get("download", False) or entry.get("rights") not in ALLOWED_RIGHTS:
        print(f"  SKIP  {sid}: link-only or not downloadable ({entry.get('rights')}). Open: {entry.get('url')}")
        return "skipped"

    dest = out_dir / filename
    expected = entry.get("sha256") or checksums.get(filename)
    if dest.exists() and not force:
        if expected:
            actual = sha256_file(dest)
            if actual == expected:
                print(f"  OK    {sid}: already present, checksum matches ({filename})")
                return "verified"
            print(f"  WARN  {sid}: existing file checksum differs; use --force to re-download")
            return "failed"
        print(f"  SKIP  {sid}: already present ({filename}); use --force to re-download")
        return "skipped"

    out_dir.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    print(f"  GET   {sid}: {url}")
    try:
        with urllib.request.urlopen(req, timeout=60) as resp, tmp.open("wb") as fh:
            total = 0
            while True:
                block = resp.read(CHUNK)
                if not block:
                    break
                fh.write(block)
                total += len(block)
        digest = sha256_file(tmp)
        if expected and digest != expected:
            tmp.unlink(missing_ok=True)
            print(f"  ERROR {sid}: checksum mismatch (expected {expected}, got {digest})")
            return "failed"
        if entry.get("sha256") and not expected:
            print("  NOTE  manifest pins a sha256 but it was not loaded")
        tmp.replace(dest)
        checksums[filename] = digest
        save_checksums(out_dir, checksums)
        rights = entry.get("rights")
        notice = entry.get("notice", "")
        print(f"  DONE  {sid}: {filename} ({total / 1024:.0f} KiB) sha256={digest}")
        print(f"        rights={rights}. {notice}")
        return "downloaded"
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        tmp.unlink(missing_ok=True)
        print(f"  FAIL  {sid}: {exc}")
        return "failed"


def verify(out_dir: Path, sources: list[dict]) -> int:
    checksums = load_checksums(out_dir)
    pinned = {safe_filename(e): (e.get("sha256") or checksums.get(safe_filename(e))) for e in sources if e.get("download")}
    failed = 0
    checked = 0
    for filename, expected in sorted(pinned.items()):
        path = out_dir / filename
        if not path.exists():
            print(f"MISSING {filename}")
            continue
        checked += 1
        if not expected:
            print(f"NO-HASH {filename} sha256={sha256_file(path)} (recorded only in checksums.json on download)")
            continue
        actual = sha256_file(path)
        if actual == expected:
            print(f"OK      {filename}")
        else:
            failed += 1
            print(f"BAD     {filename}: expected {expected}, got {actual}")
    print(f"Checked {checked} file(s), {failed} failed.")
    return 1 if failed else 0


def print_sources(sources: list[dict]) -> None:
    print(f"{'ID':28} {'DATE':11} {'RIGHTS':21} {'DL':3} TITLE")
    print("-" * 100)
    for entry in sources:
        dl = "yes" if entry.get("download") and entry.get("rights") in ALLOWED_RIGHTS else "no"
        print(f"{entry['id'][:28]:28} {str(entry.get('date',''))[:11]:11} {str(entry.get('rights',''))[:21]:21} {dl:3} {entry.get('title','')[:60]}")
        print(f"  {entry.get('url','')}")
    print("\nOnly rows with DL=yes are fetched by this script. Others are link-only/cited.")
    print("Use --id ID or --all to fetch. Downloaded copies are local and ignored by git.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--all", action="store_true", help="download all permitted, downloadable sources")
    parser.add_argument("--id", action="append", default=[], metavar="ID", help="fetch a specific source id (repeatable)")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="destination folder (default: knowledge-base/raw)")
    parser.add_argument("--force", action="store_true", help="overwrite existing files")
    parser.add_argument("--verify", action="store_true", help="verify local files against pinned/recorded SHA-256 checksums")
    args = parser.parse_args(argv)

    try:
        sources = load_sources()
    except (OSError, json.JSONDecodeError, SystemExit) as exc:
        print(f"Cannot read manifest {MANIFEST}: {exc}", file=sys.stderr)
        return 2

    out_dir = args.out
    if args.verify:
        return verify(out_dir, sources)

    if not args.all and not args.id:
        print_sources(sources)
        return 0

    by_id = {entry["id"]: entry for entry in sources}
    selected: list[dict] = []
    if args.id:
        for sid in args.id:
            if sid in by_id:
                selected.append(by_id[sid])
            else:
                print(f"Unknown source id: {sid}", file=sys.stderr)
                print("Available ids: " + ", ".join(sorted(by_id)), file=sys.stderr)
                return 2
    if args.all:
        for entry in sources:
            if entry not in selected:
                selected.append(entry)

    checksums = load_checksums(out_dir)
    counts = {"downloaded": 0, "verified": 0, "skipped": 0, "failed": 0}
    for entry in selected:
        result = download(entry, out_dir, args.force, checksums)
        counts[result] = counts.get(result, 0) + 1
    print("\nSummary: " + ", ".join(f"{k}={v}" for k, v in counts.items()))
    print(f"Local folder: {out_dir}")
    return 1 if counts["failed"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
