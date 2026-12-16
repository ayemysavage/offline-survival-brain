#!/usr/bin/env python3
"""Local RAG proxy between PocketPal AI and llama-server.

PocketPal talks to this proxy as an OpenAI-compatible server. The proxy
retrieves relevant chunks from the offline knowledge base, injects them into
the chat system prompt, then forwards the request to llama-server on loopback
and streams the answer back.

Security defaults:
- Binds 127.0.0.1 only unless --lan is given.
- In --lan mode an API key is required. It is read from desktop-server/api-key.txt
  or generated on first use and saved there (ignored by git).
- Only /v1/models, /v1/chat/completions, /props, and /health are proxied.
- Request bodies are size-limited.

Examples:
    python desktop-server/rag_proxy.py
    python desktop-server/rag_proxy.py --lan
    python desktop-server/rag_proxy.py --upstream http://127.0.0.1:9931 --port 8080 --lan
"""

from __future__ import annotations

import argparse
import hmac
import json
import math
import os
import re
import secrets
import socket
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DEFAULT_KB = ROOT / "knowledge-base"
DEFAULT_INDEX = HERE / "index" / "chunks.jsonl"
DEFAULT_KEY_FILE = HERE / "api-key.txt"
DEFAULT_UPSTREAM = "http://127.0.0.1:9931"
MAX_BODY_BYTES = 2 * 1024 * 1024
FALLBACK_LINE = "INSUFFICIENT DATA — DO NOT GUESS"

STOPWORDS = {
    "a", "about", "after", "again", "all", "also", "am", "an", "and", "any", "are", "as", "at",
    "be", "because", "been", "before", "being", "between", "both", "but", "by", "can", "cant",
    "could", "did", "do", "does", "doesnt", "doing", "dont", "down", "during", "each", "few",
    "for", "from", "further", "get", "give", "had", "has", "have", "having", "he", "her", "here",
    "hers", "herself", "him", "himself", "his", "how", "i", "if", "im", "in", "into", "is", "it",
    "its", "itself", "ive", "just", "make", "many", "may", "me", "might", "more", "most", "much",
    "must", "my", "myself", "need", "no", "nor", "not", "now", "of", "off", "on", "once", "only",
    "or", "other", "our", "ours", "ourselves", "out", "over", "own", "per", "please", "same",
    "say", "says", "she", "should", "so", "some", "such", "tell", "than", "that", "the", "their",
    "theirs", "them", "themselves", "then", "there", "these", "they", "this", "those", "through",
    "to", "too", "under", "until", "up", "very", "want", "was", "we", "were", "what", "when",
    "where", "which", "while", "who", "whom", "why", "will", "with", "without", "wont", "would",
    "you", "your", "yours", "yourself", "yourselves", "yes", "okay", "ok", "hey", "hello", "thanks",
    "thank", "help", "helping", "helped", "using", "use", "used", "really", "something", "anything",
    "control", "safe", "safely", "treat", "treated", "treating", "treatment", "stop", "stops", "stopping",
    "handle", "handling", "work", "works", "working",
}

SYNONYMS = {
    "suicide": ["suicide", "suicidal"],
    "suicidal": ["suicide", "suicidal"],
    "kill": ["suicide"],
    "himself": ["suicide"],
    "herself": ["suicide"],
    "myself": ["suicide"],
    "child": ["child", "children"],
    "children": ["child", "children"],
    "kids": ["child", "children"],
    "elderly": ["older", "adult"],
    "disabled": ["disability"],
    "disability": ["disabled", "disability"],
    "batteries": ["battery"],
    "battery": ["battery", "batteries"],
    "bleach": ["bleach", "chlorine"],
    "chlorine": ["chlorine", "bleach"],
    "cpr": ["cpr"],
    "mesh": ["mesh", "meshtastic"],
    "meshtastic": ["meshtastic", "mesh"],
}


def estimate_tokens(text: str) -> int:
    return max(1, len(text) // 4)


def stem(word: str) -> str:
    if len(word) > 4 and word.endswith("ies"):
        return word[:-3] + "y"
    if len(word) > 3 and word.endswith("s") and not word.endswith(("ss", "us", "is")):
        return word[:-1]
    if len(word) > 5 and word.endswith("ing"):
        return word[:-3]
    if len(word) > 4 and word.endswith("ed"):
        return word[:-2]
    return word


def tokenize(text: str) -> list[str]:
    words = re.findall(r"[a-z0-9][a-z0-9\-']*", text.lower())
    result = []
    for word in words:
        word = word.replace("'s", "").strip("-'")
        if len(word) < 2 or word in STOPWORDS:
            continue
        result.append(stem(word))
    return result


def strip_frontmatter(text: str) -> tuple[dict, str]:
    text = text.replace("\r\n", "\n")
    if not text.startswith("---\n"):
        return {}, text
    end = text.find("\n---\n", 4)
    if end == -1:
        return {}, text
    meta: dict = {}
    for line in text[4:end].splitlines():
        if ":" in line and not line.startswith(" "):
            key, value = line.split(":", 1)
            meta[key.strip()] = value.strip().strip('"').strip("'")
    return meta, text[end + 5:]


def compact_markdown(text: str) -> str:
    out = []
    for line in text.splitlines():
        s = line.strip()
        if re.match(r"^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$", s):
            continue
        out.append(line.rstrip())
    return re.sub(r"\n{3,}", "\n\n", "\n".join(out)).strip()


def load_chunks(index_path: Path, kb_dir: Path) -> tuple[list[dict], str]:
    chunks: list[dict] = []
    if index_path.exists():
        try:
            with index_path.open("r", encoding="utf-8") as fh:
                for line in fh:
                    line = line.strip()
                    if not line:
                        continue
                    rec = json.loads(line)
                    if isinstance(rec, dict) and rec.get("text"):
                        chunks.append({
                            "text": str(rec.get("text", "")),
                            "title": str(rec.get("title", "")),
                            "section": str(rec.get("section", "")),
                            "source": str(rec.get("source", "")),
                            "category": str(rec.get("category", "")),
                            "updated": str(rec.get("updated", "")),
                            "confidence": str(rec.get("confidence", "")),
                        })
            if chunks:
                return chunks, f"index {index_path} ({len(chunks)} chunks)"
        except (OSError, json.JSONDecodeError) as exc:
            print(f"Warning: could not read index {index_path}: {exc}. Rebuilding from Markdown.", file=sys.stderr)

    if not kb_dir.exists():
        return [], f"no index and no knowledge-base at {kb_dir}"
    for path in sorted(kb_dir.rglob("*.md")):
        if path.name.lower() == "readme.md" or "raw" in path.parts:
            continue
        try:
            raw = path.read_text(encoding="utf-8")
        except OSError:
            continue
        meta, body = strip_frontmatter(raw)
        body = compact_markdown(body)
        if not body.strip():
            continue
        if not meta.get("title"):
            m = re.search(r"^#\s+(.+)$", body, re.M)
            meta["title"] = m.group(1).strip() if m else path.stem
        try:
            rel = str(path.resolve().relative_to(ROOT)).replace("\\", "/")
        except ValueError:
            rel = path.name
        chunks.append({
            "text": body,
            "title": str(meta.get("title", "")),
            "section": str(meta.get("section", "Full guide")),
            "source": rel,
            "category": str(meta.get("category", "")),
            "updated": str(meta.get("updated", "")),
            "confidence": str(meta.get("confidence", "")),
        })
    return chunks, f"knowledge-base Markdown ({len(chunks)} guides, in-memory)"


class Retriever:
    """Small BM25 retriever for the offline corpus (stdlib only)."""

    def __init__(self, chunks: list[dict]):
        self.chunks = chunks
        self.doc_tokens: list[list[str]] = []
        self.df: Counter = Counter()
        for chunk in chunks:
            plain = strip_frontmatter(chunk["text"])[1]
            tokens = (
                tokenize(chunk["title"]) * 2
                + tokenize(chunk.get("section", ""))
                + tokenize(chunk.get("category", ""))
                + tokenize(plain)
            )
            self.doc_tokens.append(tokens)
            for term in set(tokens):
                self.df[term] += 1
        self.n = len(chunks)
        self.avgdl = (sum(len(t) for t in self.doc_tokens) / self.n) if self.n else 1.0

    def search(self, query: str, top_k: int = 3, min_score: float = 0.5) -> list[dict]:
        if not query or not self.chunks:
            return []
        q_terms: list[str] = []
        for term in tokenize(query):
            q_terms.append(term)
            for syn in SYNONYMS.get(term, []):
                q_terms.extend(tokenize(syn))
        q_terms = list(dict.fromkeys(q_terms))
        if not q_terms:
            return []
        k1, b = 1.5, 0.75
        scored: list[tuple[float, int]] = []
        for i, tokens in enumerate(self.doc_tokens):
            if not tokens:
                continue
            tf = Counter(tokens)
            dl = len(tokens)
            score = 0.0
            for term in q_terms:
                f = tf.get(term, 0)
                if not f:
                    continue
                idf = math.log(1.0 + (self.n - self.df[term] + 0.5) / (self.df[term] + 0.5))
                denom = f + k1 * (1.0 - b + b * dl / self.avgdl)
                score += idf * (f * (k1 + 1.0) / denom)
            if score > 0:
                scored.append((score, i))
        scored.sort(key=lambda pair: (-pair[0], pair[1]))
        results = []
        top_score = scored[0][0] if scored else 0.0
        for score, idx in scored[:top_k]:
            if score < min_score:
                break
            if results and score < top_score * 0.40:
                break
            item = dict(self.chunks[idx])
            item["score"] = round(score, 3)
            results.append(item)
        return results


def extract_query(messages: list) -> str:
    for message in reversed(messages):
        if not isinstance(message, dict) or message.get("role") != "user":
            continue
        content = message.get("content", "")
        if isinstance(content, str):
            return content[:2000]
        if isinstance(content, list):
            parts = []
            for part in content:
                if isinstance(part, dict) and part.get("type") in {"text", "input_text"} and isinstance(part.get("text"), str):
                    parts.append(part["text"])
            return " ".join(parts)[:2000]
    return ""


def build_reference_block(chunks: list[dict], max_chars: int) -> str:
    if not chunks:
        return ""
    header = (
        "REFERENCE EXCERPTS from the offline survival knowledge base (original summaries; may be incomplete).\n"
        "Use these excerpts as your first factual source and cite them as [1], [2], and so on. "
        "Warnings and emergency signs come first. Follow the Pal's system rules. "
        "For any dose, measurement, treatment time, or plant/mushroom identification not clearly supported by the excerpts, "
        f"do not guess: reply exactly \"{FALLBACK_LINE}\" or state what is missing. "
        "Do not invent citations or facts.\n\n"
    )
    blocks = []
    used = 0
    budget = max(1000, max_chars - len(header))
    per_chunk = max(1200, budget // max(1, len(chunks)))
    for i, chunk in enumerate(chunks, 1):
        plain = strip_frontmatter(chunk["text"])[1].strip()
        if len(plain) > per_chunk:
            cut = plain[:per_chunk]
            plain = cut.rsplit("\n", 1)[0].rstrip() + "\n[excerpt truncated]"
        label = f"[{i}] {chunk['title']}"
        if chunk.get("section"):
            label += f" — {chunk['section']}"
        meta_bits = [f"source: {chunk['source']}"]
        if chunk.get("updated"):
            meta_bits.append(f"updated: {chunk['updated']}")
        if chunk.get("confidence"):
            meta_bits.append(f"confidence: {chunk['confidence']}")
        block = f"{label} ({'; '.join(meta_bits)})\n{plain}"
        if used + len(block) > budget and blocks:
            break
        blocks.append(block)
        used += len(block)
    return header + "\n\n---\n\n".join(blocks)


def inject_context(messages: list, chunks: list[dict], max_chars: int) -> list:
    reference = build_reference_block(chunks, max_chars)
    if not reference:
        return messages
    new_messages = [dict(m) if isinstance(m, dict) else m for m in messages]
    context_message = {"role": "system", "content": reference}
    if new_messages and isinstance(new_messages[0], dict) and new_messages[0].get("role") == "system":
        first = new_messages[0]
        existing = first.get("content", "")
        if isinstance(existing, list):
            existing_text = "\n".join(p.get("text", "") for p in existing if isinstance(p, dict))
        else:
            existing_text = str(existing)
        first["content"] = (existing_text.rstrip() + "\n\n" + reference).strip()
    else:
        new_messages.insert(0, context_message)
    return new_messages


class ProxyServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(self, addr, handler, *, upstream: str, upstream_api_key: str, api_key: str,
                 retriever: Retriever, top_k: int, max_context_chars: int, timeout: float,
                 server_header: str, verbose: bool, opener: urllib.request.OpenerDirector):
        super().__init__(addr, handler)
        self.upstream = upstream.rstrip("/")
        self.upstream_api_key = upstream_api_key
        self.api_key = api_key
        self.retriever = retriever
        self.top_k = top_k
        self.max_context_chars = max_context_chars
        self.timeout = timeout
        self.server_header = server_header
        self.verbose = verbose
        self.opener = opener


class ProxyHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "RAGProxy"

    def version_string(self) -> str:
        return self.server.server_header

    def log_message(self, fmt: str, *args) -> None:
        if getattr(self.server, "verbose", False):
            sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    # -- helpers ----------------------------------------------------------
    def _authorized(self) -> bool:
        key = self.server.api_key
        if not key:
            return True
        auth = self.headers.get("Authorization", "")
        token = auth[7:].strip() if auth.lower().startswith("bearer ") else ""
        if not token:
            token = self.headers.get("x-api-key", "").strip()
        return bool(token) and hmac.compare_digest(token, key)

    def _require_auth(self) -> bool:
        if self._authorized():
            return True
        self._send_json(401, {"error": {"message": "Unauthorized: send Authorization: Bearer <key>", "type": "auth_error"}}, {"WWW-Authenticate": "Bearer"})
        self.close_connection = True
        return False

    def _send_bytes(self, status: int, body: bytes, content_type: str, extra_headers: dict | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type or "application/json")
        self.send_header("Content-Length", str(len(body)))
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _send_json(self, status: int, obj, extra_headers: dict | None = None) -> None:
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self._send_bytes(status, body, "application/json; charset=utf-8", extra_headers)

    def _error(self, status: int, message: str, err_type: str = "proxy_error") -> None:
        self._send_json(status, {"error": {"message": message, "type": err_type}})

    def _upstream_headers(self, accept: str) -> dict:
        headers = {"Accept": accept}
        if self.server.upstream_api_key:
            headers["Authorization"] = f"Bearer {self.server.upstream_api_key}"
        return headers

    def _proxy_get(self, path: str, timeout: float = 30.0) -> None:
        req = urllib.request.Request(self.server.upstream + path, method="GET", headers=self._upstream_headers("application/json"))
        try:
            with self.server.opener.open(req, timeout=timeout) as resp:
                body = resp.read()
                self._send_bytes(resp.status, body, resp.headers.get("Content-Type", "application/json"))
        except urllib.error.HTTPError as exc:
            body = exc.read()
            ct = exc.headers.get("Content-Type", "application/json") if exc.headers else "application/json"
            self._send_bytes(exc.code, body, ct)
            exc.close()
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            self._error(502, f"Cannot reach llama-server at {self.server.upstream}: {exc}")

    # -- routes -----------------------------------------------------------
    def do_GET(self) -> None:
        path = urllib.parse.urlsplit(self.path).path
        if path == "/health":
            if not self._require_auth():
                return
            self._send_json(200, {
                "status": "ok",
                "chunks": len(self.server.retriever.chunks),
                "upstream": self.server.upstream,
                "auth": bool(self.server.api_key),
            })
            return
        if path in {"/v1/models", "/props"}:
            if not self._require_auth():
                return
            self._proxy_get(path)
            return
        self._error(404, f"Not found: GET {path}")

    def do_POST(self) -> None:
        path = urllib.parse.urlsplit(self.path).path
        if path != "/v1/chat/completions":
            self._error(404, f"Not found: POST {path}")
            return
        if not self._require_auth():
            return
        length_header = self.headers.get("Content-Length")
        try:
            length = int(length_header) if length_header is not None else -1
        except ValueError:
            length = -1
        if length < 0:
            self._error(411, "Content-Length required")
            return
        if length > MAX_BODY_BYTES:
            self._error(413, "Request body too large")
            self.close_connection = True
            return
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._error(400, "Body must be JSON")
            return
        if not isinstance(data, dict) or not isinstance(data.get("messages"), list):
            self._error(400, "Body must be a JSON object with a messages list")
            return

        query = extract_query(data["messages"])
        hits = self.server.retriever.search(query, top_k=self.server.top_k)
        if hits:
            data["messages"] = inject_context(data["messages"], hits, self.server.max_context_chars)
            if self.server.verbose:
                titles = "; ".join(f"{h['title']} ({h['score']})" for h in hits)
                sys.stderr.write(f"RAG hits: {titles}\n")
        elif self.server.verbose:
            sys.stderr.write("RAG hits: none\n")

        stream = bool(data.get("stream"))
        payload = json.dumps(data, ensure_ascii=False).encode("utf-8")
        headers = {
            "Content-Type": "application/json",
            "Accept": "text/event-stream" if stream else "application/json",
            **self._upstream_headers("text/event-stream" if stream else "application/json"),
        }
        req = urllib.request.Request(self.server.upstream + "/v1/chat/completions", data=payload, headers=headers, method="POST")
        try:
            resp = self.server.opener.open(req, timeout=self.server.timeout)
        except urllib.error.HTTPError as exc:
            try:
                body = exc.read()
                ct = exc.headers.get("Content-Type", "application/json") if exc.headers else "application/json"
                self._send_bytes(exc.code, body, ct)
            finally:
                exc.close()
            return
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            self._error(502, f"Cannot reach llama-server at {self.server.upstream}: {exc}")
            return

        try:
            if stream:
                self.send_response(resp.status)
                self.send_header("Content-Type", resp.headers.get("Content-Type", "text/event-stream"))
                self.send_header("Cache-Control", "no-cache")
                self.send_header("X-Accel-Buffering", "no")
                self.send_header("Connection", "close")
                self.end_headers()
                self.close_connection = True
                try:
                    while True:
                        line = resp.readline()
                        if not line:
                            break
                        self.wfile.write(line)
                        self.wfile.flush()
                except (BrokenPipeError, ConnectionResetError):
                    pass
            else:
                body = resp.read()
                self._send_bytes(resp.status, body, resp.headers.get("Content-Type", "application/json"))
        finally:
            resp.close()

    def do_OPTIONS(self) -> None:
        self._error(405, "Method not allowed")


def detect_lan_ip() -> str:
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("10.255.255.255", 1))
        ip = sock.getsockname()[0]
        if ip and not ip.startswith("127."):
            return ip
    except OSError:
        pass
    finally:
        sock.close()
    try:
        ip = socket.gethostbyname(socket.gethostname())
        if ip and not ip.startswith("127."):
            return ip
    except OSError:
        pass
    return "127.0.0.1"


def resolve_api_key(args, key_file: Path) -> str:
    if args.api_key:
        return args.api_key.strip()
    if args.lan:
        if key_file.exists():
            key = key_file.read_text(encoding="utf-8").strip()
            if key:
                return key
        key = secrets.token_urlsafe(24)
        try:
            key_file.parent.mkdir(parents=True, exist_ok=True)
            key_file.write_text(key + "\n", encoding="utf-8")
            try:
                os.chmod(key_file, 0o600)
            except OSError:
                pass
        except OSError as exc:
            print(f"Warning: could not save API key file {key_file}: {exc}", file=sys.stderr)
        return key
    return ""


def show_qr(url: str, out_dir: Path) -> None:
    try:
        import qrcode
    except ImportError:
        print("  QR       : optional 'qrcode' package not installed. Enter the URL by hand, or run: pip install -r desktop-server/requirements.txt")
        return
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=2)
    qr.add_data(url)
    qr.make(fit=True)
    try:
        qr.print_ascii(invert=True)
    except Exception:
        pass
    out_dir.mkdir(parents=True, exist_ok=True)
    saved = []
    try:
        import qrcode.image.svg
        svg = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
        path = out_dir / "connect-qr.svg"
        svg.save(str(path))
        saved.append(path)
    except Exception:
        pass
    try:
        png = qr.make_image(fill_color="black", back_color="white")
        path = out_dir / "connect-qr.png"
        png.save(str(path))
        saved.append(path)
    except Exception:
        pass
    if saved:
        for path in saved:
            print(f"  QR saved : {path} (URL only; API key is not in the QR)")
    else:
        print("  QR saved : could not save an image; scan the text QR above or enter the URL by hand.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Offline RAG proxy between PocketPal AI and llama-server")
    parser.add_argument("--upstream", default=os.environ.get("LLAMA_SERVER_URL", DEFAULT_UPSTREAM), help="llama-server base URL (default http://127.0.0.1:9931)")
    parser.add_argument("--port", type=int, default=8080, help="proxy port (default 8080)")
    parser.add_argument("--lan", action="store_true", help="bind 0.0.0.0 so phones on the LAN can connect; requires an API key (auto-generated)")
    parser.add_argument("--api-key", default="", help="proxy API key (generated automatically in --lan mode)")
    parser.add_argument("--key-file", type=Path, default=DEFAULT_KEY_FILE, help="where the auto-generated LAN API key is saved")
    parser.add_argument("--index", type=Path, default=DEFAULT_INDEX, help="compressed JSONL index (falls back to knowledge-base Markdown)")
    parser.add_argument("--kb", type=Path, default=DEFAULT_KB, help="knowledge-base folder for fallback indexing")
    parser.add_argument("--top-k", type=int, default=3, help="number of chunks to retrieve (default 3)")
    parser.add_argument("--max-context-chars", type=int, default=15000, help="max characters of reference text injected (default 15000, about 3700 tokens)")
    parser.add_argument("--timeout", type=float, default=600.0, help="upstream read timeout in seconds (default 600)")
    parser.add_argument("--server-header", default="llama.cpp", help="Server header to advertise for PocketPal auto-detection (default llama.cpp)")
    parser.add_argument("--upstream-api-key", default=os.environ.get("UPSTREAM_API_KEY", ""), help="optional API key for llama-server itself")
    parser.add_argument("--verbose", action="store_true", help="log requests and RAG hits")
    args = parser.parse_args(argv)

    if not args.upstream.startswith(("http://", "https://")):
        print("--upstream must start with http:// or https://", file=sys.stderr)
        return 2
    if not (1 <= args.port <= 65535):
        print("--port must be between 1 and 65535", file=sys.stderr)
        return 2
    if args.top_k < 1 or args.top_k > 10:
        print("--top-k must be between 1 and 10", file=sys.stderr)
        return 2
    if args.max_context_chars < 1000:
        print("--max-context-chars must be at least 1000", file=sys.stderr)
        return 2

    chunks, source_desc = load_chunks(args.index, args.kb)
    if not chunks:
        print(f"No knowledge-base chunks loaded ({source_desc}). Run with --index or check {args.kb}.", file=sys.stderr)
        return 1
    retriever = Retriever(chunks)
    api_key = resolve_api_key(args, args.key_file)
    if args.lan and not api_key:
        print("LAN mode requires an API key. Set --api-key or use the automatic key file.", file=sys.stderr)
        return 2
    if not args.lan and args.api_key:
        print("Loopback mode with --api-key: clients on this machine must send the key.", file=sys.stderr)

    host = "0.0.0.0" if args.lan else "127.0.0.1"
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        server = ProxyServer(
            (host, args.port), ProxyHandler,
            upstream=args.upstream, upstream_api_key=args.upstream_api_key, api_key=api_key,
            retriever=retriever, top_k=args.top_k, max_context_chars=args.max_context_chars,
            timeout=args.timeout, server_header=args.server_header, verbose=args.verbose, opener=opener,
        )
    except OSError as exc:
        print(f"Could not bind {host}:{args.port}: {exc}", file=sys.stderr)
        return 1

    print("Offline Survival RAG proxy")
    print(f"  Upstream : {args.upstream}")
    print(f"  Index    : {source_desc}; top_k={args.top_k}, context budget={args.max_context_chars} chars")
    print(f"  Auth     : {'API key required' if api_key else 'none (loopback only)'}")
    print(f"  Bind     : {host}:{args.port}")
    if args.lan:
        ip = detect_lan_ip()
        url = f"http://{ip}:{args.port}"
        print("  LAN mode : use only on a trusted Wi-Fi network. Do not port-forward this port to the internet.")
        print(f"  Phone URL: {url}")
        print(f"  API key  : {api_key}")
        if args.key_file.exists():
            print(f"  Key file : {args.key_file} (ignored by git; chmod 600)")
        print("  PocketPal: Models -> + -> Add Remote Model -> scan QR or enter the URL, then paste the API key.")
        print("  QR       : URL only. Keep the API key private.")
        show_qr(url, HERE / "logs")
    else:
        print(f"  Local URL: http://127.0.0.1:{args.port}")
        print("  Note     : loopback only. Use --lan to let a phone on the same Wi-Fi connect.")
    print("  Start llama-server first, for example: llama-server -m model.gguf --host 127.0.0.1 --port 9931 -c 8192 -ngl 99")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping proxy.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
