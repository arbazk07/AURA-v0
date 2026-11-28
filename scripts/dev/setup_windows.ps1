$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $Root

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Node.js 22.17.0 or newer is required. Install Node.js and rerun this script.'
}
$NodeVersion = (node -p "process.versions.node").Trim()
$NodeParts = $NodeVersion.Split('.') | ForEach-Object { [int]$_ }
if ($NodeParts[0] -lt 22 -or ($NodeParts[0] -eq 22 -and $NodeParts[1] -lt 17)) {
    throw "Found Node $NodeVersion. AURA requires Node.js 22.17.0 or newer."
}
Write-Host "Using Node $NodeVersion"

$PythonCommand = Get-Command py -ErrorAction SilentlyContinue
if ($PythonCommand) {
    $PythonVersion = $null
    foreach ($Candidate in @('3.12', '3.11')) {
        & py "-$Candidate" -c "import sys; assert sys.version_info >= (3, 11); print(sys.version.split()[0])" *> $null
        if ($LASTEXITCODE -eq 0) {
            $PythonVersion = $Candidate
            break
        }
    }
    if (-not $PythonVersion) {
        throw 'Install Python 3.12 (recommended) or 3.11, then rerun setup.'
    }
    Write-Host "Using Python $PythonVersion"
    if (-not (Test-Path '.venv\Scripts\python.exe')) { & py "-$PythonVersion" -m venv .venv }
} else {
    if (-not (Get-Command python -ErrorAction SilentlyContinue)) { throw 'Install Python 3.11 or 3.12.' }
    & python -c "import sys; assert sys.version_info[:2] in ((3, 11), (3, 12)), 'Python 3.11 or 3.12 required'; print('Using Python', sys.version.split()[0])"
    if ($LASTEXITCODE -ne 0) { throw 'Install Python 3.12 (recommended) or 3.11.' }
    if (-not (Test-Path '.venv\Scripts\python.exe')) { & python -m venv .venv }
}

$VenvPython = Join-Path $Root '.venv\Scripts\python.exe'
& $VenvPython -m pip install --upgrade pip
& $VenvPython -m pip install -e './backend[osm,sumo,test]'
if ($LASTEXITCODE -ne 0) { throw 'Python dependency installation failed.' }

$SumoHome = (& $VenvPython -c 'import sumo; print(sumo.SUMO_HOME)').Trim()
if (-not (Test-Path (Join-Path $SumoHome 'tools\traci\__init__.py'))) {
    throw "TraCI tools were not found under SUMO_HOME=$SumoHome"
}
if (-not (Test-Path (Join-Path $SumoHome 'tools\randomTrips.py'))) {
    throw "SUMO randomTrips.py was not found under SUMO_HOME=$SumoHome"
}
$env:SUMO_HOME = $SumoHome
$env:Path = "$(Join-Path $SumoHome 'bin');$env:Path"
if (-not (Get-Command sumo -ErrorAction SilentlyContinue)) {
    if (-not (Get-Command sumo.exe -ErrorAction SilentlyContinue)) {
        throw 'SUMO executable was not found on PATH.'
    }
}
Write-Host "Using SUMO_HOME=$SUMO_HOME"

npm --prefix frontend ci
if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
if (-not $env:NODE_OPTIONS) {
    $env:NODE_OPTIONS = '--max-old-space-size=8192'
}
if (-not $env:RAYON_NUM_THREADS) {
    $env:RAYON_NUM_THREADS = '2'
}
& $VenvPython -m simulation.scenarios.islamabad_pilot.experiment --scenario all
if ($LASTEXITCODE -ne 0) { throw 'Pilot demand generation failed.' }
& $VenvPython -m pytest -c backend/pyproject.toml -q
if ($LASTEXITCODE -ne 0) { throw 'Python test suite failed.' }
npm --prefix frontend run lint
if ($LASTEXITCODE -ne 0) { throw 'Frontend lint failed.' }
npm --prefix frontend run build
if ($LASTEXITCODE -ne 0) { throw 'Frontend production build failed.' }

Write-Host ''
Write-Host 'AURA setup and validation sequence completed. Review all command output above.'
Write-Host 'Start backend in this PowerShell session:'
Write-Host '  .\.venv\Scripts\Activate.ps1'
Write-Host '  $env:SUMO_HOME = (& python -c "import sumo; print(sumo.SUMO_HOME)").Trim()'
Write-Host '  $env:Path = "$env:SUMO_HOME\bin;$env:Path"'
Write-Host '  python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000'
Write-Host 'Start frontend in another terminal:'
Write-Host '  npm --prefix frontend run dev -- --host 127.0.0.1'
