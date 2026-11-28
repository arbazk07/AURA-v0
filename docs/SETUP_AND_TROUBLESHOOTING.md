# Setup and troubleshooting

## Supported local toolchain

- Python 3.11 or 3.12 (tested; newer versions are not certified for this project).
- Node.js 22.17.0+ and npm.
- The project's Python extra installs Eclipse SUMO 1.18.0 and PyOsmium.
- Internet access during installation; network access is also needed for external basemap imagery.

The minimum Node version is set to 22.17.0 because the lockfile pins Cesium 1.147.0, whose package metadata declares Node `>=22.17.0`. Vite 8 has a lower minimum (`^20.19.0 || >=22.12.0`), but Cesium is stricter.

## Manual Windows PowerShell setup

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e "./backend[osm,sumo,test]"
$env:SUMO_HOME = (& python -c "import sumo; print(sumo.SUMO_HOME)").Trim()
$env:Path = "$env:SUMO_HOME\bin;$env:Path"
Test-Path "$env:SUMO_HOME\tools\traci\__init__.py"
node --version
npm --version
npm --prefix frontend ci
python -m simulation.scenarios.islamabad_pilot.experiment --scenario all
python -m pytest -c backend/pyproject.toml -q
npm --prefix frontend run lint
npm --prefix frontend run build
```

If PowerShell blocks activation, use the process-scoped policy in the README command or invoke `.venv\Scripts\python.exe` directly without activating.

## Manual macOS/Linux setup

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -e "./backend[osm,sumo,test]"
export SUMO_HOME="$(python -c 'import sumo; print(sumo.SUMO_HOME)')"
export PATH="$SUMO_HOME/bin:$PATH"
test -f "$SUMO_HOME/tools/traci/__init__.py"
node --version
npm --version
npm --prefix frontend ci
python -m simulation.scenarios.islamabad_pilot.experiment --scenario all
python -m pytest -c backend/pyproject.toml -q
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Common failure modes

### Islamabad pilot reports no demand levels

The API scans `data/generated/islamabad_pilot_experiment/{low,medium,high}/simulation.sumocfg`. The archive does not include these generated experiment folders. Install SUMO, set `SUMO_HOME`, then run:

```bash
python -m simulation.scenarios.islamabad_pilot.experiment --scenario all
```

Do not weaken the test that checks pilot availability. Fix the reproducibility step.

### `ModuleNotFoundError: osmium`

The OSM pipeline extra was not installed. Install from the repository root:

```bash
python -m pip install -e "./backend[osm,sumo,test]"
```

The OSM tests import `osmium` during test collection, even when the tests do not perform a full network rebuild.

### `SUMO_HOME` or `traci` cannot be found

Confirm the SUMO extra installed correctly:

```bash
python -c "import sumo; print(sumo.SUMO_HOME)"
```

Set `SUMO_HOME` to that printed directory and ensure its `tools/traci/__init__.py` file exists. The experiment generator also needs SUMO's `tools/randomTrips.py`. The SUMO binary should be available on `PATH` for the experiment runner; add `$SUMO_HOME/bin` (or the Windows `bin` directory) to `PATH`.

### SUMO is installed but the API cannot start

- Check `sumo --version` (or `sumo.exe --version`).
- Check the generated scenario `.sumocfg` and route files exist.
- Start the backend from the repository root so Python package imports resolve.
- Do not run multiple backend workers against the current process-global simulation manager. Use one worker until state ownership is redesigned.

### Frontend fails at install/build

- Check `node --version` is at least 22.17.0.
- Use `npm --prefix frontend ci`, not `npm install`, to honor the lockfile.
- If a dependency was deliberately changed, regenerate and review the lockfile with the intended Node/npm version.
- Confirm Cesium static assets are copied by the Vite plugin during build.
- On Windows, run `scripts/dev/setup_windows.ps1` to choose Python 3.12 or 3.11 and set a larger Node heap for the Cesium build. Avoid running multiple Vite servers/builds concurrently on memory-constrained machines.

### Map basemap is blank but vector roads work

The map imagery requires internet access and a tile provider. The local network GeoJSON/vector fallback is separate from the imagery layer. Preserve OpenStreetMap attribution and show a useful offline state rather than treating missing tiles as missing simulation data.

### Backend starts, but WebSocket telemetry stops

Check the simulation is running, only one client is advancing the simulation, and the WebSocket connection remains open. Re-run the WebSocket tests after setup. If the previously reported timing-sensitive test still fails, investigate event ordering and synchronization; do not mask the failure with arbitrary sleeps or loosen assertions without proving the correct behavior.
