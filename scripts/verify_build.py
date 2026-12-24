#!/usr/bin/env python3
"""Verify that committed generated files match a fresh rebuild.

Uses ONLY Python standard library modules. It copies the source tree to a
temporary folder, runs every builder there, and compares the outputs with the
working tree. It also checks that app version strings agree.

Run from anywhere:
    python3 scripts/verify_build.py

Exit code 0 means all JSON, HTML, and ZIP bytes match a fresh build. ZIP files
use fixed timestamps, so a rebuild with no source changes is byte-identical.
"""

import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILDERS = [
    "build_survival_index.py",
    "build_single_file.py",
    "build_print_master.py",
    "build_field_handbook.py",
    "build_share_pack.py",
]
BYTE_FILES = [
    "offline-survival-brain.html",
    "print-master.html",
    "field-handbook.html",
]
ZIP_FILES = [
    "web-app-offline.zip",
    "offline-survival-share-pack.zip",
]


def sha256_bytes(data):
    import hashlib

    return hashlib.sha256(data).hexdigest()


def sha256_file(path):
    return sha256_bytes(path.read_bytes())


def zip_contents(path):
    with zipfile.ZipFile(path) as archive:
        return {name: sha256_bytes(archive.read(name)) for name in sorted(archive.namelist())}


def ignore_for_copy(directory, names):
    ignored = []
    for name in names:
        if name in {"raw", "__pycache__", ".DS_Store", ".git", ".pytest_cache"} or name.startswith("."):
            ignored.append(name)
    return ignored


def run_builders(workdir):
    for script in BUILDERS:
        result = subprocess.run(
            [sys.executable, str(workdir / "scripts" / script)],
            cwd=str(workdir),
            capture_output=True,
            text=True,
        )
        if result.returncode != 0:
            print(f"Builder failed in temp rebuild: {script}")
            print(result.stdout)
            print(result.stderr)
            return False
    return True


def check_versions():
    problems = []
    sw = (ROOT / "web-app" / "sw.js").read_text(encoding="utf-8")
    app = (ROOT / "web-app" / "app.js").read_text(encoding="utf-8")
    index = (ROOT / "web-app" / "index.html").read_text(encoding="utf-8")
    sw_match = re.search(r'const VERSION = "([^"]+)"', sw)
    app_match = re.search(r'const APP_VERSION = "([^"]+)"', app)
    index_match = re.search(r'id="display-version">([^<]+)<', index)
    versions = {
        "web-app/sw.js VERSION": sw_match.group(1) if sw_match else None,
        "web-app/app.js APP_VERSION": app_match.group(1) if app_match else None,
        "web-app/index.html display-version": index_match.group(1).strip() if index_match else None,
    }
    values = set(versions.values())
    if None in values or len(values) != 1:
        problems.append(f"app version strings do not agree: {versions}")
    single = (ROOT / "offline-survival-brain.html").read_text(encoding="utf-8") if (ROOT / "offline-survival-brain.html").exists() else ""
    for label, value in versions.items():
        if value and value not in single:
            problems.append(f"{value} from {label} is missing in offline-survival-brain.html")
    return problems, next(iter(values)) if len(values) == 1 else None


QUERY_PATTERN_RE = re.compile(r"\b(\w+): /([^/\n]+)/")


def read_query_pattern_refs(text, patterns):
    refs = []
    for match in re.finditer(r"QUERY_PATTERNS\.(\w+)|/([^/\n]+)/", text):
        if match.group(1):
            name = match.group(1)
            if name not in patterns:
                raise ValueError(f"unknown pattern {name}")
            refs.append(patterns[name])
        else:
            refs.append(match.group(2))
    return refs


def parse_search_rules(app):
    patterns_block = re.search(r"const QUERY_PATTERNS = \{(.*?)\n\};", app, re.S)
    if not patterns_block:
        raise ValueError("QUERY_PATTERNS table not found")
    patterns = {name: source for name, source in QUERY_PATTERN_RE.findall(patterns_block.group(1))}
    guide_block = re.search(r"const QUERY_GUIDE_RULES = \[(.*?)\n\];", app, re.S)
    if not guide_block:
        raise ValueError("QUERY_GUIDE_RULES table not found")
    rules = []
    for rule_text in re.findall(r"\n  \{(.*?)\n  \}", guide_block.group(1), re.S):
        guides_match = re.search(r"guides: \[([^\]]*)\]", rule_text)
        guides = re.findall(r'"([^"]+)"', guides_match.group(1)) if guides_match else []
        if not guides:
            raise ValueError("guide rule without guides")
        pattern_refs = read_query_pattern_refs(rule_text.split("unless:")[0], patterns)
        if len(pattern_refs) != 1:
            raise ValueError(f"guide rule needs one pattern: {rule_text.strip()[:80]}")
        unless_sources = []
        if "unless:" in rule_text:
            unless_part = rule_text.split("unless:", 1)[1].split("guides:")[0]
            unless_sources = read_query_pattern_refs(unless_part, patterns)
        rules.append(
            {
                "pattern": re.compile(pattern_refs[0]),
                "unless": [re.compile(source) for source in unless_sources],
                "guides": guides,
            }
        )
    if not rules:
        raise ValueError("QUERY_GUIDE_RULES has no rules")
    return rules


def normalize_query(query):
    text = unicodedata.normalize("NFKD", str(query).lower())
    text = "".join(char for char in text if not unicodedata.combining(char))
    return re.sub(r"\s+", " ", text).strip()


def match_query_pins(rules, query):
    normalized = normalize_query(query)
    pins = []
    for rule in rules:
        if not rule["pattern"].search(normalized):
            continue
        if any(pattern.search(normalized) for pattern in rule["unless"]):
            continue
        for guide_id in rule["guides"]:
            if guide_id not in pins:
                pins.append(guide_id)
    return pins


def check_search_rules():
    problems = []
    app = (ROOT / "web-app" / "app.js").read_text(encoding="utf-8")
    index = json.loads((ROOT / "web-app" / "data" / "survival-index.json").read_text(encoding="utf-8"))
    guide_ids = {manual.get("id") for manual in index.get("manuals", [])}
    try:
        rules = parse_search_rules(app)
    except (ValueError, re.error) as error:
        problems.append(f"web-app/app.js: search rules could not be parsed ({error})")
        return problems
    pinned = sorted({guide_id for rule in rules for guide_id in rule["guides"]})
    for guide_id in pinned:
        if guide_id not in guide_ids:
            problems.append(f"web-app/app.js: search guide pin not in index: {guide_id}")
    regressions_path = ROOT / "scripts" / "search_regressions.json"
    if not regressions_path.is_file():
        problems.append("missing scripts/search_regressions.json")
        return problems
    regressions = json.loads(regressions_path.read_text(encoding="utf-8"))
    if not isinstance(regressions, dict) or len(regressions) < 20:
        problems.append("scripts/search_regressions.json must map at least 20 queries to guide IDs or null")
        return problems
    for query, expected in regressions.items():
        if expected is not None and expected not in guide_ids:
            problems.append(f"search regression expects unknown guide: {query!r} -> {expected}")
            continue
        pins = match_query_pins(rules, query)
        actual = pins[0] if pins else None
        if actual != expected:
            problems.append(f"search pin regression: {query!r} -> {actual}, expected {expected}")
    return problems


def main():
    problems = []
    version_problems, version = check_versions()
    problems.extend(version_problems)
    problems.extend(check_search_rules())

    with tempfile.TemporaryDirectory(prefix="osb-verify-") as tmp_name:
        tmp = Path(tmp_name)
        for folder in ("knowledge-base", "scripts", "web-app"):
            shutil.copytree(ROOT / folder, tmp / folder, ignore=ignore_for_copy)
        for name in ("LICENSE", "ATTRIBUTION.md"):
            if (ROOT / name).exists():
                shutil.copy2(ROOT / name, tmp / name)
        if not run_builders(tmp):
            return 1

        relative_files = [
            "web-app/data/survival-index.json",
            "web-app/data/index-manifest.json",
        ]
        manifest = json.loads((tmp / "web-app/data/index-manifest.json").read_text(encoding="utf-8"))
        for category in manifest.get("categories", []):
            name = category.get("file") or f"categories/{category.get('id')}.json"
            relative_files.append("web-app/data/" + name)

        for rel in relative_files + BYTE_FILES:
            fresh = tmp / rel
            current = ROOT / rel
            if not fresh.is_file():
                problems.append(f"fresh build did not create {rel}")
                continue
            if not current.is_file():
                problems.append(f"missing generated file: {rel}")
                continue
            if sha256_file(fresh) != sha256_file(current):
                problems.append(f"generated file is out of date: {rel}")

        for rel in ZIP_FILES:
            fresh = tmp / rel
            current = ROOT / rel
            if not fresh.is_file() or not current.is_file():
                problems.append(f"missing zip: {rel}")
                continue
            if sha256_file(fresh) == sha256_file(current):
                continue
            fresh_map = zip_contents(fresh)
            current_map = zip_contents(current)
            if fresh_map == current_map:
                detail = "zip metadata or timestamps differ"
            else:
                missing = sorted(set(fresh_map) - set(current_map))
                extra = sorted(set(current_map) - set(fresh_map))
                changed = sorted(name for name in fresh_map.keys() & current_map.keys() if fresh_map[name] != current_map[name])
                parts = []
                if missing:
                    parts.append(f"missing {missing[:3]}")
                if extra:
                    parts.append(f"extra {extra[:3]}")
                if changed:
                    parts.append(f"changed {changed[:3]}")
                detail = "; ".join(parts) or "mismatch"
            problems.append(f"generated zip is out of date: {rel} ({detail})")

        category_dir = ROOT / "web-app/data/categories"
        expected_category_files = {
            Path(category.get("file") or f"categories/{category.get('id')}.json").name
            for category in manifest.get("categories", [])
        }
        actual_category_files = {path.name for path in category_dir.glob("*.json")}
        if actual_category_files != expected_category_files:
            extra = sorted(actual_category_files - expected_category_files)
            missing = sorted(expected_category_files - actual_category_files)
            problems.append(f"category files do not match manifest (missing {missing}, extra {extra})")

    if problems:
        print("BUILD DRIFT: generated files do not match a fresh rebuild.")
        for item in problems:
            print(f"  - {item}")
        return 1
    print(f"PASS: generated files match a fresh rebuild; app version {version} agrees everywhere.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
