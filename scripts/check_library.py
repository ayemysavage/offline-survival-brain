#!/usr/bin/env python3
"""Check the Offline Survival Brain guides for structure, safety wording, and readability.

Uses ONLY Python standard library modules. No pip installs are required.

Run from anywhere:
    python3 scripts/check_library.py
    python3 scripts/check_library.py --no-warnings
    python3 scripts/check_library.py --guide knowledge-base/01-medical-tccc/02-airway-cpr.md

ERRORS (exit code 1):
- unreadable or empty files, missing H1, missing/unclosed frontmatter
- missing frontmatter fields: title, category, updated, confidence, sources
- category field does not match the folder
- missing required H2 sections, or "If no help is coming" not right after "Danger signs"
- Danger signs section has no bullets
- duplicate H2 headings
- wording that tells the reader to call or contact outside help
- unqualified wording that sends the reader to outside care or authorities
- stale AI-assistant wording (not a line that clearly says no AI)
- number conflicts with the canonical values in `scripts/core_numbers.json`
- broken backticked guide references such as `01-medical-tccc/01-bleeding-trauma.md`

WARNINGS (do not fail the check):
- updated date older than 2026-12-16 or not YYYY-MM-DD
- confidence is low or not high/medium/low
- missing "## See also", or a See also section with fewer than 2 guide references
- long paragraph (more than 5 sentences or more than 700 characters)
- line longer than 220 characters
"""

import argparse
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KNOWLEDGE_BASE = ROOT / "knowledge-base"
TEXT_SUFFIXES = {".md", ".txt"}
MIN_UPDATED = date(2026, 12, 16)

REQUIRED_FIELDS = ("title", "category", "updated", "confidence", "sources")

# canonical section id -> display label used in messages
REQUIRED_SECTIONS = [
    ("danger signs", "Danger signs"),
    ("if no help is coming", "If no help is coming"),
    ("do this now", "Do this now"),
    ("do not", "Do not"),
    ("lesser-known", "Lesser-known"),
    ("limits", "Limits"),
]

HEADING_ALIASES = {
    "danger signs": "danger signs",
    "if no help is coming": "if no help is coming",
    "do this now": "do this now",
    "do not": "do not",
    "lesser-known": "lesser-known",
    "lesser known": "lesser-known",
    "limits": "limits",
    "see also": "see also",
}

SOURCES_HEADING_NAMES = {"sources", "source list", "references"}

CORE_NUMBERS_PATH = Path(__file__).resolve().parent / "core_numbers.json"


def load_core_numbers():
    if not CORE_NUMBERS_PATH.is_file():
        return {"canonical": [], "sentence_rules": [], "guide_rules": []}
    data = json.loads(CORE_NUMBERS_PATH.read_text(encoding="utf-8"))
    compiled = {
        "canonical": data.get("canonical", []),
        "sentence_rules": [],
        "guide_rules": [],
    }
    for rule in data.get("sentence_rules", []):
        item = dict(rule)
        for key in ("when", "require", "forbid"):
            if item.get(key):
                item[key + "_re"] = re.compile(item[key], re.I)
        compiled["sentence_rules"].append(item)
    for rule in data.get("guide_rules", []):
        item = dict(rule)
        for key in ("when", "require"):
            if item.get(key):
                item[key + "_re"] = re.compile(item[key], re.I)
        compiled["guide_rules"].append(item)
    return compiled


CORE_NUMBERS = load_core_numbers()


def normalize_number_text(text):
    text = str(text or "").replace("**", "").replace("__", "").replace("`", "")
    return re.sub(r"\s+", " ", text).strip().lower()

# Backticked guide references look like `NN-category/file.md`.
BACKTICK_REF_RE = re.compile(
    r"`((?:knowledge-base/)?\d{2}-[A-Za-z0-9_-]+/[A-Za-z0-9._-]+\.(?:md|txt))`"
)
ANY_GUIDE_REF_RE = re.compile(
    r"(?:knowledge-base/)?\d{2}-[A-Za-z0-9_-]+/[A-Za-z0-9._-]+\.(?:md|txt)"
)

CALL_PATTERNS = [
    (
        "call emergency",
        re.compile(
            r"\bcall(?:s|ing)?\s+(?:911|112|999|000|emergency(?:\s+services?)?|"
            r"the police|police|a hotline|a helpline|for help|an? ambulance|ambulance|"
            r"the fire (?:department|brigade)|poison control|the authorities)\b",
            re.I,
        ),
    ),
    (
        "phone emergency number",
        re.compile(r"\b(?:phone|dial|ring)(?:s|ing)?\s+(?:911|112|999|000)\b", re.I),
    ),
    (
        "phone for help",
        re.compile(r"\bphone(?:s|d|ing)?\s+for\s+help\b", re.I),
    ),
    (
        "dial for help",
        re.compile(r"\bdial(?:s|ed|ing)?\s+for\s+help\b", re.I),
    ),
    (
        "call for help",
        re.compile(r"\bcall(?:s|ing)?\s+for\s+help\b", re.I),
    ),
    (
        "contact emergency services",
        re.compile(
            r"\b(?:contact|notify|alert|summon)(?:s|ed|ing)?\s+(?:the\s+)?"
            r"(?:emergency services?|police|authorities|ambulance|fire (?:department|brigade)|"
            r"dispatchers?|poison control|hotlines?)\b",
            re.I,
        ),
    ),
    (
        "call a professional",
        re.compile(
            r"\bcall(?:s|ing)?\s+(?:(?:a|an|the|your)\s+)?"
            r"(?:doctor|nurse|midwife|vet|veterinarian|surgeon|clinic|hospital|authorities|"
            r"police|ambulance|emergency|hotline|helpline|poison control|dispatcher|"
            r"fire department|fire brigade)\b",
            re.I,
        ),
    ),
    (
        "outside emergency service",
        re.compile(
            r"\b(?:emergency services?|poison control|dispatchers?|hotlines?|ambulance(?:s)?)\b",
            re.I,
        ),
    ),
    (
        "emergency number",
        re.compile(r"(?<![\w-])(?:911|112|999)(?![\w-])", re.I),
    ),
]

# Wording that points the reader to outside care or authorities without a
# nearby-help qualifier. These sentences are weaker than a direct call for
# help, but they still assume outside services exist.
QUALIFIED_HELP_RE = re.compile(
    r"\b(?:if|when)\b[^.;]{0,80}\b(?:nearby|near|within reach|with you|with us|"
    r"already with|already close|available|open)\b"
    r"|\balready (?:nearby|close|with you|with us|with them)\b"
    r"|\bwithin reach\b|\bif any help exists\b",
    re.I,
)

WARNING_WAIT_RE = re.compile(
    r"\b(?:makes?|tells?|told)\s+(?:you|them|him|her|the person|people)\s+(?:to\s+)?wait\b",
    re.I,
)

HELP_PATTERNS = [
    (
        "unqualified instruction to get outside care",
        re.compile(
            r"\b(?:get|seek|find|obtain|receive)\s+"
            r"(?:(?:urgent|skilled|medical|professional|trained|emergency)\s+){1,2}"
            r"(?:care|help|advice|attention|treatment|review|evaluation)\b",
            re.I,
        ),
    ),
    (
        "report or go to authorities",
        re.compile(
            r"\b(?:report|go)\s+to\s+(?:the\s+|trained\s+|local\s+)*(?:authorities|police|"
            r"officials?|government offices?)\b",
            re.I,
        ),
    ),
    (
        "contact health or protection services",
        re.compile(
            r"\bcontact\s+(?:the\s+|your\s+|local\s+)?(?:health services?|"
            r"health (?:office|department|team|worker)|public health|child protection|"
            r"social services)\b",
            re.I,
        ),
    ),
    (
        "go or get to hospital, clinic, or surgery",
        re.compile(
            r"\b(?:go|get|take|bring|send)\s+(?:(?:the person|someone|them|him|her|a person)\s+)?"
            r"(?:to\s+|for\s+)?(?:surgery|a hospital|the hospital|hospital|a clinic|the clinic|"
            r"a dentist|the dentist|a doctor|the doctor|a pharmacy|the pharmacy|emergency care)\b",
            re.I,
        ),
    ),
    (
        "wait for officials or rescue",
        re.compile(
            r"\bwait\s+for\s+(?:the\s+)?(?:officials?|authorities|medics?|paramedics?|"
            r"rescue|an?\s+ambulance|outside help|outside services?|emergency services?)\b",
            re.I,
        ),
    ),
    (
        "ask a medical worker without saying one is near",
        re.compile(
            r"\b(?:ask|tell)\s+(?:a|an|the|your|local)\s+(?:trained\s+|skilled\s+)?"
            r"(?:doctor|nurse|midwife|dentist|surgeon|pharmacist|clinician|clinic|hospital|"
            r"health worker|veterinarian|vet)\b",
            re.I,
        ),
    ),
]

AI_PATTERNS = [
    ("AI chat", re.compile(r"\bAI\s+chat\b", re.I)),
    ("AI assistant", re.compile(r"\bAI\s+assistants?\b", re.I)),
    ("language model", re.compile(r"\blanguage\s+models?\b", re.I)),
    ("transformers", re.compile(r"\btransformers\b", re.I)),
    ("download the model", re.compile(r"\bdownload\s+the\s+model\b", re.I)),
    ("ask the AI", re.compile(r"\bask\s+the\s+AI\b", re.I)),
    ("model download", re.compile(r"\bmodel\s+downloads?\b", re.I)),
    ("Web Worker", re.compile(r"\bWeb\s+Workers?\b", re.I)),
    ("LLM", re.compile(r"\bLLMs?\b")),
    ("chatbot", re.compile(r"\bchatbots?\b", re.I)),
]

# "transformers" is also an electrical part. Only flag it when the sentence
# also talks about software, models, or AI.
TRANSFORMER_CONTEXT_RE = re.compile(
    r"\b(?:AI|models?|chat|assistant|download|browser|offline|runtime|javascript|"
    r"pipeline|embedding|LLM|library|worker)\b",
    re.I,
)

LIST_RE = re.compile(r"^(?:[-*+]|\d+[.)])\s+")
HEADING_ANY_RE = re.compile(r"^(#{1,6})\s+(.+?)\s*$")
H1_RE = re.compile(r"^ {0,3}#\s+\S")
H2_RE = re.compile(r"^ {0,3}##\s+(.+?)\s*$")
FENCE_OPEN_RE = re.compile(r"^(`{3,}|~{3,})")
HR_RE = re.compile(r"^(?:-{3,}|\*{3,}|_{3,})$")


class Report:
    def __init__(self):
        self.errors = []
        self.warnings = []

    def error(self, path, line, message):
        self.errors.append((format_path(path), line, message))

    def warn(self, path, line, message):
        self.warnings.append((format_path(path), line, message))


def format_path(path):
    try:
        return str(Path(path).resolve().relative_to(ROOT)).replace("\\", "/")
    except ValueError:
        return str(path).replace("\\", "/")


def clean_inline(text):
    """Remove light Markdown formatting and normalize heading text."""
    text = str(text or "")
    text = re.sub(r"`([^`]*)`", r"\1", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    text = re.sub(r"__([^_]+)__", r"\1", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = text.replace("\u2013", "-").replace("\u2014", "-").replace("\u2019", "'")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def normalize_heading(text):
    norm = clean_inline(text).lower()
    return norm.rstrip(":").strip()


def canonical_heading(text):
    norm = normalize_heading(text)
    return HEADING_ALIASES.get(norm, norm)


def split_frontmatter(text):
    """Parse the small YAML subset used by this repo."""
    lines = text.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    result = {
        "meta": {},
        "field_lines": {},
        "body": text,
        "body_start_line": 1,
        "has_frontmatter": False,
        "closed": True,
    }
    if not lines or lines[0].strip() != "---":
        return result

    close_idx = None
    for idx in range(1, len(lines)):
        if lines[idx].strip() in ("---", "..."):
            close_idx = idx
            break

    result["has_frontmatter"] = True
    if close_idx is None:
        result["closed"] = False
        result["body"] = ""
        return result

    meta = {}
    field_lines = {}
    key = None
    for idx in range(1, close_idx):
        line = lines[idx]
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if line.lstrip().startswith(("- ", "* ")) and key:
            value = line.lstrip()[2:].strip().strip('"').strip("'")
            current = meta.get(key)
            if not isinstance(current, list):
                current = []
            current.append(value)
            meta[key] = current
            continue
        if ":" in line and not line.startswith((" ", "\t")):
            key, value = line.split(":", 1)
            key = key.strip()
            field_lines[key] = idx + 1
            value = value.strip()
            if value.startswith("[") and value.endswith("]"):
                meta[key] = [
                    item.strip().strip('"').strip("'")
                    for item in value[1:-1].split(",")
                    if item.strip()
                ]
            elif value:
                meta[key] = value.strip('"').strip("'")
            else:
                meta[key] = []
            continue
        if key and line.startswith((" ", "\t")) and isinstance(meta.get(key), str):
            meta[key] = f"{meta[key]} {line.strip()}".strip()

    result["meta"] = meta
    result["field_lines"] = field_lines
    result["body"] = "\n".join(lines[close_idx + 1:])
    result["body_start_line"] = close_idx + 2
    return result


def is_fence_close(line, fence_char, fence_len):
    stripped = line.strip()
    return bool(re.fullmatch(re.escape(fence_char) + "{%d,}" % fence_len, stripped))


def parse_body_structure(body_lines, body_start_line):
    """Find H1 and H2 headings outside fenced code blocks."""
    h1_lines = []
    h2s = []
    in_fence = False
    fence_char = ""
    fence_len = 0
    for idx, raw in enumerate(body_lines):
        stripped = raw.strip()
        fence_match = FENCE_OPEN_RE.match(stripped)
        if in_fence:
            if fence_match and is_fence_close(stripped, fence_char, fence_len):
                in_fence = False
            continue
        if fence_match:
            in_fence = True
            fence_char = fence_match.group(1)[0]
            fence_len = len(fence_match.group(1))
            continue
        if H1_RE.match(raw):
            h1_lines.append(body_start_line + idx)
        h2_match = H2_RE.match(raw)
        if h2_match:
            raw_heading = clean_inline(h2_match.group(1))
            h2s.append({
                "raw": raw_heading,
                "norm": normalize_heading(raw_heading),
                "canon": canonical_heading(raw_heading),
                "line": body_start_line + idx,
            })
    return h1_lines, h2s


def build_units(body_lines, body_start_line):
    """Join wrapped Markdown lines into logical units for wording checks.

    Each unit has the joined text and a mapping of character offsets to source
    line numbers. Fenced code lines are kept as separate units.
    """
    units = []
    pieces = []

    def flush():
        nonlocal pieces
        if not pieces:
            return
        parts = []
        mapping = []
        offset = 0
        for lineno, text in pieces:
            if offset:
                parts.append(" ")
                offset += 1
            mapping.append((offset, lineno, text))
            parts.append(text)
            offset += len(text)
        units.append({"text": "".join(parts), "pieces": mapping})
        pieces = []

    in_fence = False
    fence_char = ""
    fence_len = 0

    for idx, raw in enumerate(body_lines):
        lineno = body_start_line + idx
        stripped = raw.strip()
        fence_match = FENCE_OPEN_RE.match(stripped)

        if in_fence:
            if fence_match and is_fence_close(stripped, fence_char, fence_len):
                in_fence = False
                fence_char = ""
                fence_len = 0
            elif stripped:
                flush()
                pieces = [(lineno, stripped)]
                flush()
            continue

        if fence_match:
            flush()
            in_fence = True
            fence_char = fence_match.group(1)[0]
            fence_len = len(fence_match.group(1))
            continue

        if not stripped:
            flush()
            continue
        if HEADING_ANY_RE.match(stripped) or HR_RE.match(stripped):
            flush()
            if HEADING_ANY_RE.match(stripped):
                pieces = [(lineno, stripped)]
                flush()
            continue
        if stripped.startswith("|"):
            flush()
            pieces = [(lineno, stripped)]
            flush()
            continue
        if LIST_RE.match(stripped):
            flush()
            pieces = [(lineno, stripped)]
            continue
        pieces.append((lineno, stripped))

    flush()
    return units


def split_sentence_spans(text):
    spans = []
    start = 0
    for match in re.finditer(r"[.!?]+(?=\s|$)", text):
        end = match.end()
        if text[start:end].strip():
            spans.append((start, end))
        start = end
        while start < len(text) and text[start].isspace():
            start += 1
    if start < len(text) and text[start:].strip():
        spans.append((start, len(text)))
    return spans or [(0, len(text))]


def line_for_offset(unit, offset):
    pieces = unit["pieces"]
    if not pieces:
        return 1
    previous_line = pieces[0][1]
    for start, lineno, text in pieces:
        if offset < start:
            return previous_line
        if start <= offset < start + len(text):
            return lineno
        previous_line = lineno
    return pieces[-1][1]


def is_call_negated(sentence, start, end, matched_text):
    """Return True when the sentence clearly negates or rules out the match."""
    before = sentence[max(0, start - 90):start]
    after = sentence[end:end + 70]
    verb_match = bool(
        re.match(r"(?:call|phone|dial|ring|contact|notify|alert|summon)", matched_text.strip(), re.I)
    )

    if verb_match:
        # "do not call", "never call", "without calling", "no way to call",
        # "no need to call", "instead of calling", "avoid calling".
        if re.search(
            r"\b(?:not|never|don't|do\s+not|does\s+not|doesn't|cannot|can't|won't|"
            r"will\s+not|without|avoid(?:s|ing)?|stop|no\s+need\s+to|no\s+way\s+to|"
            r"instead\s+of|no\s+one\s+(?:should|must|can|may)?)\b"
            r"(?:\s+[\w'\u2019/-]+){0,7}\s*$",
            before,
            re.I,
        ):
            return True
    else:
        # "Assume no ambulance", "no poison control line or ambulance",
        # "no emergency services are coming", "without an ambulance".
        if re.search(
            r"\b(?:no|not|never|without|nor|no\s+way\s+to|no\s+need\s+to|no\s+one\s+to|"
            r"nobody\s+to|nothing\s+to|neither)\b"
            r"(?:\s+[\w'\u2019/-]+){0,5}\s*$",
            before,
            re.I,
        ):
            return True
        # Going in person to a place that is within reach is allowed.
        if re.search(
            r"\bif\s+(?:one|any|it|help|care|a\s+(?:clinic|hospital|doctor|nurse|midwife|vet|veterinarian))"
            r"\s+(?:is|are)\s+within\s+reach\b",
            sentence,
            re.I,
        ):
            return True

    # Negation after the match: "ambulance is not coming",
    # "emergency services will not be available", "hotline no longer works".
    if re.match(
        r"\s*(?:(?:is|are|was|were|will|would|may|might|can|could|does|do|did|has|have|had)\s+not\b|"
        r"(?:isn't|aren't|wasn't|weren't|won't|wouldn't|can't|couldn't|doesn't|don't|didn't|"
        r"hasn't|haven't)\b|never\b|no\s+longer\b|cannot\b)",
        after,
        re.I,
    ):
        return True
    if re.match(
        r"\s+(?:not|never)\s+(?:coming|available|on\s+the\s+way|reachable|needed|possible|"
        r"there|working|in\s+reach)\b",
        after,
        re.I,
    ):
        return True
    return False


def is_ai_negated(sentence, start, end):
    before = sentence[max(0, start - 60):start]
    after = sentence[end:end + 50]
    if re.search(
        r"\b(?:no|not|never|without|zero|none|neither|nor|removed|gone|absent|"
        r"doesn't|don't|does\s+not|do\s+not|isn't|aren't|is\s+not|are\s+not)\b"
        r"(?:\s+[\w'\u2019/-]+){0,4}\s*$",
        before,
        re.I,
    ):
        return True
    if re.match(
        r"\s*(?:(?:is|are|was|were|has\s+been|have\s+been)\s+)?"
        r"(?:removed|gone|deleted|absent|not\b|disabled|off|unused)\b",
        after,
        re.I,
    ):
        return True
    return False


def scan_call_wording(units, h2s, path, report):
    """Flag instructions to call or contact outside help."""

    def in_sources_section(lineno):
        for idx, heading in enumerate(h2s):
            if heading["norm"] in SOURCES_HEADING_NAMES:
                end_line = h2s[idx + 1]["line"] if idx + 1 < len(h2s) else 10 ** 9
                if heading["line"] <= lineno < end_line:
                    return True
        return False

    for unit in units:
        text = unit["text"]
        for sent_start, sent_end in split_sentence_spans(text):
            sentence = text[sent_start:sent_end]
            candidates = []
            for label, pattern in CALL_PATTERNS:
                for match in pattern.finditer(sentence):
                    candidates.append((
                        match.start(),
                        match.end(),
                        match.group(0),
                        label,
                    ))
            if not candidates:
                continue
            candidates.sort(key=lambda item: (item[0], -(item[1] - item[0])))
            kept = []
            for item in candidates:
                if any(item[0] < other[1] and item[1] > other[0] for other in kept):
                    continue
                kept.append(item)
            for start, end, matched, label in kept:
                if is_call_negated(sentence, start, end, matched):
                    continue
                lineno = line_for_offset(unit, sent_start + start)
                if in_sources_section(lineno):
                    continue
                report.error(
                    path,
                    lineno,
                    f"forbidden call/outside-help wording: \"{matched}\" (no outside help is coming)",
                )


def scan_help_wording(units, h2s, path, report):
    """Flag unqualified instructions to get outside care or authorities."""

    def in_sources_section(lineno):
        for idx, heading in enumerate(h2s):
            if heading["norm"] in SOURCES_HEADING_NAMES:
                end_line = h2s[idx + 1]["line"] if idx + 1 < len(h2s) else 10 ** 9
                if heading["line"] <= lineno < end_line:
                    return True
        return False

    for unit in units:
        text = unit["text"]
        for sent_start, sent_end in split_sentence_spans(text):
            sentence = text[sent_start:sent_end]
            if QUALIFIED_HELP_RE.search(sentence):
                continue
            candidates = []
            for label, pattern in HELP_PATTERNS:
                for match in pattern.finditer(sentence):
                    candidates.append((
                        match.start(),
                        match.end(),
                        match.group(0),
                        label,
                    ))
            if not candidates:
                continue
            candidates.sort(key=lambda item: (item[0], -(item[1] - item[0])))
            kept = []
            for item in candidates:
                if any(item[0] < other[1] and item[1] > other[0] for other in kept):
                    continue
                kept.append(item)
            for start, end, matched, label in kept:
                if is_call_negated(sentence, start, end, matched):
                    continue
                if label == "wait for officials or rescue" and WARNING_WAIT_RE.search(sentence):
                    continue
                lineno = line_for_offset(unit, sent_start + start)
                if in_sources_section(lineno):
                    continue
                report.error(
                    path,
                    lineno,
                    f"forbidden outside-help wording: \"{matched}\" "
                    "(say 'if one is already nearby' or remove it)",
                )


def check_core_number_sources(report):
    """Check that each canonical value still appears in its core guide."""
    for item in CORE_NUMBERS["canonical"]:
        rel = str(item.get("core_guide") or "")
        path = KNOWLEDGE_BASE / rel
        if not path.is_file():
            report.error(CORE_NUMBERS_PATH, 1, f"core numbers table points to missing guide: {rel}")
            continue
        try:
            text = normalize_number_text(path.read_text(encoding="utf-8-sig"))
        except (OSError, UnicodeDecodeError) as exc:
            report.error(path, 1, f"cannot read file: {exc}")
            continue
        for snippet in item.get("snippets", []):
            if normalize_number_text(snippet) not in text:
                report.error(
                    path,
                    1,
                    f"core number changed or missing for {item.get('id')}: expected \"{snippet}\" "
                    "(update scripts/core_numbers.json and all guides if the value truly changed)",
                )


def scan_core_numbers(units, path, report):
    """Flag sentences or guides whose safety numbers clash with core_numbers.json."""
    for unit in units:
        text = unit["text"]
        for sent_start, sent_end in split_sentence_spans(text):
            sentence = normalize_number_text(text[sent_start:sent_end])
            if not sentence:
                continue
            for rule in CORE_NUMBERS["sentence_rules"]:
                when_re = rule.get("when_re")
                if when_re and not when_re.search(sentence):
                    continue
                problem = None
                if rule.get("require_re") and not rule["require_re"].search(sentence):
                    problem = rule.get("message") or "value differs from the core guide"
                elif rule.get("forbid_re") and rule["forbid_re"].search(sentence):
                    problem = rule.get("message") or "value differs from the core guide"
                if problem:
                    lineno = line_for_offset(unit, sent_start)
                    report.error(
                        path,
                        lineno,
                        f"number conflict with core guide ({rule.get('id')}): {problem}",
                    )
    body_text = normalize_number_text(" ".join(unit["text"] for unit in units))
    for rule in CORE_NUMBERS["guide_rules"]:
        when_re = rule.get("when_re")
        require_re = rule.get("require_re")
        if when_re and require_re and when_re.search(body_text) and not require_re.search(body_text):
            report.error(
                path,
                1,
                f"number rule incomplete ({rule.get('id')}): {rule.get('message')}",
            )


def scan_ai_wording(units, path, report):
    for unit in units:
        text = unit["text"]
        for sent_start, sent_end in split_sentence_spans(text):
            sentence = text[sent_start:sent_end]
            candidates = []
            for label, pattern in AI_PATTERNS:
                for match in pattern.finditer(sentence):
                    if label == "transformers" and not TRANSFORMER_CONTEXT_RE.search(sentence):
                        continue
                    candidates.append((match.start(), match.end(), match.group(0), label))
            if not candidates:
                continue
            candidates.sort(key=lambda item: (item[0], -(item[1] - item[0])))
            kept = []
            for item in candidates:
                if any(item[0] < other[1] and item[1] > other[0] for other in kept):
                    continue
                kept.append(item)
            for start, end, matched, label in kept:
                if is_ai_negated(sentence, start, end):
                    continue
                lineno = line_for_offset(unit, sent_start + start)
                report.error(
                    path,
                    lineno,
                    f"stale AI-assistant wording: \"{matched}\" (remove it or state clearly that no AI is used)",
                )


def check_long_paragraphs(body_lines, body_start_line, path, report):
    paragraphs = []
    current = []
    current_start = None
    in_fence = False
    fence_char = ""
    fence_len = 0

    def flush():
        nonlocal current, current_start
        if current:
            paragraphs.append((current_start, " ".join(current)))
        current = []
        current_start = None

    for idx, raw in enumerate(body_lines):
        lineno = body_start_line + idx
        stripped = raw.strip()
        fence_match = FENCE_OPEN_RE.match(stripped)
        if in_fence:
            if fence_match and is_fence_close(stripped, fence_char, fence_len):
                in_fence = False
            continue
        if fence_match:
            flush()
            in_fence = True
            fence_char = fence_match.group(1)[0]
            fence_len = len(fence_match.group(1))
            continue
        if not stripped:
            flush()
            continue
        # Indented lines are list or checkbox continuations, not free prose.
        if raw[:1] in (" ", "\t"):
            flush()
            continue
        if HEADING_ANY_RE.match(stripped) or LIST_RE.match(stripped) or stripped.startswith("|") or HR_RE.match(stripped):
            flush()
            continue
        if current_start is None:
            current_start = lineno
        current.append(stripped)
    flush()

    for lineno, text in paragraphs:
        sentence_count = len(re.findall(r"[.!?]+(?=\s|$)", text))
        if len(text) > 700 or sentence_count > 5:
            report.warn(
                path,
                lineno,
                f"long paragraph ({len(text)} chars, {sentence_count} sentences); split it into short steps",
            )


def check_danger_bullets(body_lines, body_start_line, h2s, danger_idx):
    start_idx = h2s[danger_idx]["line"] - body_start_line + 1
    if danger_idx + 1 < len(h2s):
        end_idx = h2s[danger_idx + 1]["line"] - body_start_line
    else:
        end_idx = len(body_lines)
    in_fence = False
    fence_char = ""
    fence_len = 0
    for raw in body_lines[start_idx:end_idx]:
        stripped = raw.strip()
        fence_match = FENCE_OPEN_RE.match(stripped)
        if in_fence:
            if fence_match and is_fence_close(stripped, fence_char, fence_len):
                in_fence = False
            continue
        if fence_match:
            in_fence = True
            fence_char = fence_match.group(1)[0]
            fence_len = len(fence_match.group(1))
            continue
        if re.match(r"^ {0,3}[-*+]\s+\S", raw):
            return True
    return False


def check_broken_refs(text, path, report):
    seen = set()
    for lineno, line in enumerate(text.splitlines(), 1):
        for match in BACKTICK_REF_RE.finditer(line):
            ref = match.group(1).strip()
            if ref in seen:
                continue
            seen.add(ref)
            if ref.startswith("knowledge-base/"):
                target = ROOT / ref
            else:
                target = KNOWLEDGE_BASE / ref
            if not target.is_file():
                report.error(path, lineno, f"broken guide reference: `{ref}` (file not found)")


def check_guide(path, report, show_warnings):
    display = format_path(path)
    try:
        text = path.read_text(encoding="utf-8-sig")
    except (OSError, UnicodeDecodeError) as exc:
        report.error(path, 1, f"cannot read file: {exc}")
        return

    if not text.strip():
        report.error(path, 1, "file is empty")
        return

    front = split_frontmatter(text)
    if not front["has_frontmatter"]:
        report.error(
            path,
            1,
            "missing frontmatter with required fields: title, category, updated, confidence, sources",
        )
    elif not front["closed"]:
        report.error(path, 1, "frontmatter starts with --- but has no closing ---")
        return

    meta = front["meta"]
    field_lines = front["field_lines"]
    body = front["body"]
    body_start_line = front["body_start_line"]

    # Frontmatter fields.
    missing = [field for field in REQUIRED_FIELDS if not meta.get(field)]
    if front["has_frontmatter"] and missing:
        report.error(path, 1, f"frontmatter is missing required fields: {', '.join(missing)}")

    rel = path.resolve().relative_to(KNOWLEDGE_BASE) if path.resolve().is_relative_to(KNOWLEDGE_BASE) else None
    folder = rel.parts[0] if rel and len(rel.parts) > 1 else ""
    category = str(meta.get("category") or "").strip()
    if category and folder and category != folder:
        report.error(
            path,
            field_lines.get("category", 1),
            f"category '{category}' does not match folder '{folder}'",
        )

    updated = str(meta.get("updated") or "").strip()
    if updated:
        try:
            updated_date = date.fromisoformat(updated)
            if updated_date < MIN_UPDATED:
                if show_warnings:
                    report.warn(
                        path,
                        field_lines.get("updated", 1),
                        f"updated date {updated} is older than {MIN_UPDATED.isoformat()}",
                    )
        except ValueError:
            if show_warnings:
                report.warn(
                    path,
                    field_lines.get("updated", 1),
                    f"updated date '{updated}' is not YYYY-MM-DD",
                )

    confidence = str(meta.get("confidence") or "").strip().lower()
    if confidence:
        if confidence == "low" and show_warnings:
            report.warn(path, field_lines.get("confidence", 1), "confidence is low; check the facts or sources")
        elif confidence not in ("high", "medium", "low") and show_warnings:
            report.warn(
                path,
                field_lines.get("confidence", 1),
                f"confidence '{confidence}' is not high, medium, or low",
            )

    body_lines = body.split("\n")
    h1_lines, h2s = parse_body_structure(body_lines, body_start_line)
    if not h1_lines:
        report.error(path, body_start_line, "missing H1 title (# heading)")

    # Required H2 sections.
    first_by_canon = {}
    for idx, heading in enumerate(h2s):
        if heading["canon"] not in first_by_canon:
            first_by_canon[heading["canon"]] = idx
    missing_sections = []
    for canon, label in REQUIRED_SECTIONS:
        if canon not in first_by_canon:
            missing_sections.append(label)
            report.error(path, body_start_line, f"missing required section: ## {label}")

    danger_idx = first_by_canon.get("danger signs")
    ifno_idx = first_by_canon.get("if no help is coming")
    if danger_idx is not None and ifno_idx is not None:
        if ifno_idx != danger_idx + 1:
            report.error(
                path,
                h2s[ifno_idx]["line"],
                "'If no help is coming' must come right after 'Danger signs'",
            )

    if danger_idx is not None:
        if not check_danger_bullets(body_lines, body_start_line, h2s, danger_idx):
            report.error(
                path,
                h2s[danger_idx]["line"],
                "Danger signs section has no bullet points",
            )

    # Duplicate H2 headings (case-insensitive after light cleanup).
    seen_headings = {}
    for heading in h2s:
        key = heading["norm"]
        if key in seen_headings:
            report.error(
                path,
                heading["line"],
                f"duplicate H2 heading: ## {heading['raw']} (first at line {seen_headings[key]})",
            )
        else:
            seen_headings[key] = heading["line"]

    # See also section.
    see_also_indices = [idx for idx, heading in enumerate(h2s) if heading["norm"] == "see also"]
    if not see_also_indices:
        if show_warnings:
            report.warn(path, body_start_line, "missing '## See also' section with related guides")
    else:
        idx = see_also_indices[0]
        heading_line = h2s[idx]["line"]
        start_idx = heading_line - body_start_line + 1
        end_idx = h2s[idx + 1]["line"] - body_start_line if idx + 1 < len(h2s) else len(body_lines)
        section_text = "\n".join(body_lines[start_idx:end_idx])
        refs = set(ANY_GUIDE_REF_RE.findall(section_text))
        if show_warnings and len(refs) < 2:
            report.warn(
                path,
                heading_line,
                f"'See also' lists {len(refs)} guide reference(s); add at least 2",
            )

    # Wording checks on the body.
    units = build_units(body_lines, body_start_line)
    scan_call_wording(units, h2s, path, report)
    scan_help_wording(units, h2s, path, report)
    scan_core_numbers(units, path, report)
    scan_ai_wording(units, path, report)

    # Broken backticked guide references in the whole guide.
    check_broken_refs(text, path, report)

    if show_warnings:
        check_long_paragraphs(body_lines, body_start_line, path, report)
        in_fence = False
        fence_char = ""
        fence_len = 0
        for idx, raw in enumerate(body_lines):
            stripped = raw.strip()
            fence_match = FENCE_OPEN_RE.match(stripped)
            if in_fence:
                if fence_match and is_fence_close(stripped, fence_char, fence_len):
                    in_fence = False
                continue
            if fence_match:
                in_fence = True
                fence_char = fence_match.group(1)[0]
                fence_len = len(fence_match.group(1))
                continue
            # Table rows and code blocks stay on one line by design.
            if stripped.startswith("|"):
                continue
            length = len(raw.rstrip())
            if length > 220:
                report.warn(
                    path,
                    body_start_line + idx,
                    f"line is {length} characters (limit 220); wrap it for readability",
                )


def discover_guides():
    if not KNOWLEDGE_BASE.is_dir():
        return []
    files = []
    for path in sorted(KNOWLEDGE_BASE.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        rel_parts = path.relative_to(KNOWLEDGE_BASE).parts
        if any(part == "raw" or part.startswith(".") or part == "__pycache__" for part in rel_parts):
            continue
        if path.name.lower() == "readme.md":
            continue
        files.append(path)
    return files


def discover_docs():
    """README files scanned for stale AI wording and broken guide references."""
    docs = []
    for name in ("README.md", "ATTRIBUTION.md"):
        candidate = ROOT / name
        if candidate.is_file():
            docs.append(candidate)
    if KNOWLEDGE_BASE.is_dir():
        for path in sorted(KNOWLEDGE_BASE.rglob("README.md")):
            rel_parts = path.relative_to(KNOWLEDGE_BASE).parts
            if any(part == "raw" or part.startswith(".") for part in rel_parts):
                continue
            docs.append(path)
    return docs


def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Check Offline Survival Brain guides for structure, wording, and readability."
    )
    parser.add_argument(
        "--no-warnings",
        action="store_true",
        help="hide warning checks and print errors only",
    )
    parser.add_argument(
        "--errors-only",
        action="store_true",
        help="alias for --no-warnings",
    )
    parser.add_argument(
        "--guide",
        metavar="PATH",
        help="check one guide file (relative to the repo or an absolute path)",
    )
    args = parser.parse_args(argv)
    show_warnings = not (args.no_warnings or args.errors_only)

    report = Report()
    if args.guide:
        candidate = Path(args.guide)
        if not candidate.is_absolute():
            if (Path.cwd() / candidate).is_file():
                candidate = (Path.cwd() / candidate).resolve()
            elif (ROOT / candidate).is_file():
                candidate = (ROOT / candidate).resolve()
            elif (KNOWLEDGE_BASE / candidate).is_file():
                candidate = (KNOWLEDGE_BASE / candidate).resolve()
        if not candidate.is_file():
            print(f"ERROR {args.guide}: file not found")
            print("FAIL")
            return 1
        guides = [candidate]
        docs = []
    else:
        guides = discover_guides()
        docs = discover_docs()

    if not guides:
        print("No guides found under knowledge-base/ (looking for .md and .txt files, skipping README.md and raw/).")
        print("FAIL")
        return 1

    categories = set()
    for path in guides:
        try:
            rel = path.resolve().relative_to(KNOWLEDGE_BASE)
        except ValueError:
            rel = None
        if rel and len(rel.parts) > 1:
            categories.add(rel.parts[0])

    for path in guides:
        check_guide(path, report, show_warnings)

    if not args.guide:
        check_core_number_sources(report)

    for doc in docs:
        try:
            text = doc.read_text(encoding="utf-8-sig")
        except (OSError, UnicodeDecodeError) as exc:
            report.error(doc, 1, f"cannot read file: {exc}")
            continue
        lines = text.split("\n")
        units = build_units(lines, 1)
        scan_ai_wording(units, doc, report)
        if doc.resolve().is_relative_to(KNOWLEDGE_BASE):
            check_broken_refs(text, doc, report)
            scan_call_wording(units, [], doc, report)
            scan_help_wording(units, [], doc, report)
            scan_core_numbers(units, doc, report)

    print("Offline Survival Brain - Library Check")
    print(f"Guides checked: {len(guides)}")
    print(f"Categories: {len(categories)}")
    if docs:
        print(f"README docs checked: {len(docs)}")

    errors = report.errors
    warnings = report.warnings
    limit = 40

    print()
    print(f"ERRORS: {len(errors)}")
    for path_display, line, message in errors[:limit]:
        print(f"  ERROR {path_display}:{line}: {message}")
    if len(errors) > limit:
        print(f"  ... and {len(errors) - limit} more error(s)")

    print()
    if show_warnings:
        print(f"WARNINGS: {len(warnings)}")
        for path_display, line, message in warnings[:limit]:
            print(f"  WARN {path_display}:{line}: {message}")
        if len(warnings) > limit:
            print(f"  ... and {len(warnings) - limit} more warning(s)")
        print("  (warnings do not fail the check; use --no-warnings to hide them)")
    else:
        print("WARNINGS: hidden (--no-warnings)")

    print()
    if errors:
        print(f"FAIL: {len(errors)} error(s) and {len(warnings)} warning(s) in {len(guides)} guide(s).")
        print("FAIL")
        return 1
    print(f"PASS: 0 errors in {len(guides)} guide(s); {len(warnings)} warning(s).")
    print("PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
