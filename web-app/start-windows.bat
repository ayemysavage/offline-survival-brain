@echo off
setlocal
rem Offline Survival Brain - Windows launcher
rem Starts a local HTTP server on http://localhost:8080 and opens the app in your browser.
rem Opening index.html as file:// blocks Service Worker offline caching and browser storage.

cd /d "%~dp0"

set "PORT=8080"
set "URL=http://localhost:%PORT%/"
set "PY="

where py >nul 2>&1
if not errorlevel 1 set "PY=py -3"

if not defined PY (
  where python >nul 2>&1
  if not errorlevel 1 set "PY=python"
)

if not defined PY (
  echo Python 3 was not found.
  echo Install it from https://www.python.org/downloads/ and check "Add python.exe to PATH".
  echo Then run this launcher again.
  pause
  exit /b 1
)

rem Show a clear message if port 8080 is already in use.
%PY% -c "import socket,sys; s=socket.socket(); s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); sys.exit(0 if s.connect_ex(('127.0.0.1', %PORT%)) != 0 else 1)" >nul 2>&1
if errorlevel 1 (
  echo Port %PORT% is already in use. Another server may be running.
  echo Open %URL% to check, or stop the program using port %PORT% and run this launcher again.
  pause
  exit /b 1
)

echo Starting Offline Survival Brain at %URL% ...
start "Offline Survival Brain Server" cmd /k "%PY% -m http.server %PORT% --bind 127.0.0.1"

rem Give the local server a moment to start, then open the default browser.
timeout /t 2 /nobreak >nul
start "" "%URL%"

echo The local server is running in a separate window.
echo Keep that server window open while you use the app. Close it to stop the server.
echo If your browser did not open, visit: %URL%
timeout /t 4 /nobreak >nul
endlocal
