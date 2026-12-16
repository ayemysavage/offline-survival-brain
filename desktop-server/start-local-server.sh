#!/usr/bin/env bash
# Start the offline RAG proxy on macOS/Linux.
# Examples:
#   ./desktop-server/start-local-server.sh
#   ./desktop-server/start-local-server.sh --lan
#   ./desktop-server/start-local-server.sh --lan --port 8080
set -euo pipefail
cd "$(dirname "$0")"

PYTHON="${PYTHON:-python3}"
if ! command -v "$PYTHON" >/dev/null 2>&1; then
  echo "Python 3 is required. Install it and try again." >&2
  exit 1
fi

if [ ! -x ".venv/bin/python" ]; then
  echo "Creating local virtual environment in desktop-server/.venv ..."
  "$PYTHON" -m venv .venv
fi

# Install optional/helper dependencies once. The proxy still runs without qrcode.
if ! .venv/bin/python -c "import qrcode" >/dev/null 2>&1; then
  echo "Installing helper packages (qrcode, pypdf) ..."
  .venv/bin/python -m pip install --quiet --disable-pip-version-check -r requirements.txt
fi

exec .venv/bin/python rag_proxy.py "$@"
