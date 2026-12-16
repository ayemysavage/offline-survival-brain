#!/bin/bash
# Offline Survival Brain - macOS launcher
# Starts a local HTTP server on http://localhost:8080 and opens the app in your browser.
# (Opening index.html as file:// blocks Service Worker offline caching and browser storage.)

set -u
cd "$(dirname "$0")" || exit 1

PORT=8080
URL="http://localhost:${PORT}/"
LOG_FILE="${TMPDIR:-/tmp}/offline-survival-web.log"

pause_on_error() {
  echo ""
  read -r -p "Press Enter to close this window..." _
}

if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 was not found."
  echo "Install it from https://www.python.org/downloads/ or run: xcode-select --install"
  echo "Then run this launcher again."
  pause_on_error
  exit 1
fi

if ! python3 -c "import socket, sys; s = socket.socket(); s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); sys.exit(0 if s.connect_ex(('127.0.0.1', ${PORT})) != 0 else 1)" >/dev/null 2>&1; then
  echo "Port ${PORT} is already in use. Another server may be running."
  echo "Open ${URL} to check, or stop the program using port ${PORT} and run this launcher again."
  pause_on_error
  exit 1
fi

echo "Starting Offline Survival Brain at ${URL} ..."
python3 -m http.server "${PORT}" --bind 127.0.0.1 >"${LOG_FILE}" 2>&1 &
SERVER_PID=$!

cleanup() {
  if kill -0 "${SERVER_PID}" 2>/dev/null; then
    kill "${SERVER_PID}" 2>/dev/null || true
    wait "${SERVER_PID}" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

sleep 0.7
if ! kill -0 "${SERVER_PID}" 2>/dev/null; then
  echo "The local server did not start. Details:"
  cat "${LOG_FILE}" 2>/dev/null || true
  pause_on_error
  exit 1
fi

if command -v open >/dev/null 2>&1; then
  open "${URL}" >/dev/null 2>&1 || echo "Open ${URL} in your browser."
else
  echo "Open ${URL} in your browser."
fi

echo "Offline Survival Brain is running at ${URL}"
echo "Keep this window open while you use the app. Press Ctrl+C to stop the server."
echo ""
wait "${SERVER_PID}"
