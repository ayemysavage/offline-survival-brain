# Start the offline RAG proxy on Windows (PowerShell).
# Examples:
#   .\desktop-server\start-local-server.ps1
#   .\desktop-server\start-local-server.ps1 --lan
#   .\desktop-server\start-local-server.ps1 --lan --port 8080
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

$venvPython = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
if (-not (Test-Path -LiteralPath $venvPython)) {
    $launcher = $null
    if (Get-Command py -ErrorAction SilentlyContinue) {
        Write-Host "Creating local virtual environment in desktop-server\.venv ..."
        & py -3 -m venv .venv
    } elseif (Get-Command python -ErrorAction SilentlyContinue) {
        Write-Host "Creating local virtual environment in desktop-server\.venv ..."
        & python -m venv .venv
    } else {
        Write-Error "Python 3 is required. Install it from python.org and try again."
        exit 1
    }
}

if (-not (Test-Path -LiteralPath $venvPython)) {
    Write-Error "Virtual environment was not created. Run 'py -3 -m venv .venv' manually."
    exit 1
}

& $venvPython -c "import qrcode" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Installing helper packages (qrcode, pypdf) ..."
    & $venvPython -m pip install --quiet --disable-pip-version-check -r requirements.txt
}

& $venvPython rag_proxy.py @args
exit $LASTEXITCODE
