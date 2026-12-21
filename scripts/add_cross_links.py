#!/usr/bin/env python3
"""Add or refresh a '## See also' section at the end of every guide.

Uses ONLY Python standard library modules. Related guides are chosen by simple
word overlap (cosine similarity), with at least one guide from another
category when a close match exists. Every guide gets two or three links.
The script is safe to run again: it replaces the old See also section.
"""

import math
import re
from collections import Counter
from pathlib import Path

import build_survival_index as builder

ROOT = Path(__file__).resolve().parent.parent
KNOWLEDGE_BASE = ROOT / "knowledge-base"

EXTRA_STOPWORDS = {
    "also", "may", "can", "use", "used", "using", "make", "makes", "keep", "keeps",
    "need", "needs", "first", "two", "one", "three", "like", "well", "often", "even",
    "much", "many", "most", "some", "any", "every", "each", "other", "into", "onto",
    "over", "under", "after", "before", "when", "then", "than", "that", "this",
    "these", "those", "with", "without", "from", "have", "has", "had", "will",
    "would", "could", "should", "about", "there", "their", "they", "them", "what",
    "which", "while", "where", "your", "yours", "our", "ours", "does", "doing",
    "more", "only", "very", "always", "never", "still", "just", "take", "takes",
    "give", "gives", "good", "best", "safe", "safety", "check", "checks", "clean",
    "water", "food", "people", "person", "guide", "guides", "help", "helps", "using",
    "about", "above", "below", "between", "through", "during", "within", "small",
    "large", "long", "short", "high", "low", "new", "old", "time", "times", "day",
    "days", "week", "weeks", "month", "months", "year", "years", "work", "works",
    "part", "parts", "place", "places", "thing", "things", "way", "ways", "know",
}
STOPWORDS = set(builder.STOPWORDS) | EXTRA_STOPWORDS


def content_tokens(text):
    words = re.findall(r"[a-z][a-z0-9'-]{2,}", text.lower())
    return [word.strip("'-") for word in words if len(word) >= 4 and word not in STOPWORDS]


def load_guides():
    files, _ = builder.discover_manual_files()
    guides = []
    for path in files:
        try:
            raw = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError):
            continue
        meta, body = builder.parse_frontmatter(raw)
        title = builder.extract_title(meta, body, path)
        cleaned = builder.clean_body(body, title)
        rel = path.relative_to(builder.KNOWLEDGE_BASE)
        folder = rel.parts[0] if len(rel.parts) > 1 else "general"
        guide_id = rel.with_suffix("").as_posix()
        counts = Counter(content_tokens(title))
        counts.update(content_tokens(title))
        counts.update(content_tokens(cleaned))
        if not counts:
            continue
        guides.append({
            "path": path,
            "id": guide_id,
            "title": title,
            "folder": folder,
            "category": builder.category_name_for(folder, builder.KNOWLEDGE_BASE / folder),
            "raw": raw,
            "counts": counts,
        })
    return guides


def build_vectors(guides):
    total = len(guides)
    df = Counter()
    for guide in guides:
        df.update(guide["counts"].keys())
    idf = {word: math.log((total + 1) / (freq + 1)) + 1.0 for word, freq in df.items()}
    vectors = []
    for guide in guides:
        vector = {}
        for word, count in guide["counts"].items():
            if word not in idf:
                continue
            vector[word] = (1.0 + math.log(count)) * idf[word]
        norm = math.sqrt(sum(value * value for value in vector.values())) or 1.0
        vectors.append({word: value / norm for word, value in vector.items()})
    return vectors


def similarity(a, b):
    if len(a) > len(b):
        a, b = b, a
    return sum(value * b.get(word, 0.0) for word, value in a.items())


def pick_related(index, guides, vectors):
    guide = guides[index]
    scores = []
    for other_index, other in enumerate(guides):
        if other_index == index:
            continue
        score = similarity(vectors[index], vectors[other_index])
        scores.append((score, other_index))
    same = sorted((item for item in scores if guides[item[1]]["folder"] == guide["folder"]), reverse=True)
    cross = sorted((item for item in scores if guides[item[1]]["folder"] != guide["folder"]), reverse=True)

    chosen = []
    seen = set()

    def add(item):
        if item[1] in seen:
            return
        seen.add(item[1])
        chosen.append(item)

    for item in same[:2]:
        add(item)
    for item in cross:
        if len([entry for entry in chosen if guides[entry[1]]["folder"] != guide["folder"]]) >= 2:
            break
        if item[0] >= 0.09:
            add(item)
        elif not any(guides[entry[1]]["folder"] != guide["folder"] for entry in chosen):
            # Keep at least one cross-category link when the best match is weak.
            add(item)
            break
    for item in same[2:]:
        if len(chosen) >= 3:
            break
        add(item)
    chosen.sort(key=lambda item: (-item[0], guides[item[1]]["title"]))
    return [item[1] for item in chosen[:4]]


def main():
    guides = load_guides()
    if not guides:
        print("No guides found in knowledge-base/.")
        return 1
    vectors = build_vectors(guides)
    updated = 0
    link_total = 0
    for index, guide in enumerate(guides):
        related = pick_related(index, guides, vectors)
        if not related:
            continue
        lines = ["## See also", ""]
        for other_index in related:
            other = guides[other_index]
            link = f"../{other['id']}.md"
            lines.append(f"- [{other['title']}]({link}) — {other['category']}")
        section = "\n".join(lines)
        text = guide["raw"].replace("\r\n", "\n")
        stripped = re.sub(r"\n*## See also\n.*?(?=\n## |\Z)", "", text, flags=re.S).rstrip()
        new_text = f"{stripped}\n\n{section}\n"
        if new_text != text:
            guide["path"].write_text(new_text, encoding="utf-8")
            updated += 1
        link_total += len(related)
    print(f"Updated {updated} of {len(guides)} guides with See also sections ({link_total} links).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
