#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

if [[ -z "${PYTHON_BIN:-}" ]]; then
  for candidate in python3.12 python3.11; do
    if command -v "$candidate" >/dev/null 2>&1; then
      PYTHON_BIN="$candidate"
      break
    fi
  done
  PYTHON_BIN="${PYTHON_BIN:-python3}"
fi
if ! command -v "$PYTHON_BIN" >/dev/null 2>&1; then
  echo "Python was not found. Install Python 3.11 or 3.12 and set PYTHON_BIN if needed." >&2
  exit 1
fi

"$PYTHON_BIN" - <<'PY'
import sys
if sys.version_info[:2] not in ((3, 11), (3, 12)):
    raise SystemExit("AURA currently supports Python 3.11 or 3.12.")
print(f"Using Python {sys.version.split()[0]}")
PY

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22.17.0 or newer is required. Install Node and rerun this script." >&2
  exit 1
fi
node - <<'JS'
const [major, minor, patch] = process.versions.node.split('.').map(Number)
if (major < 22 || (major === 22 && (minor < 17))) {
  console.error(`Found Node ${process.versions.node}; AURA requires Node 22.17.0 or newer.`)
  process.exit(1)
}
console.log(`Using Node ${process.versions.node}`)
JS

if [[ ! -d .venv ]]; then
  "$PYTHON_BIN" -m venv .venv
fi
# shellcheck disable=SC1091
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -e "./backend[osm,sumo,test]"

SUMO_HOME="$(python -c 'import sumo; print(sumo.SUMO_HOME)')"
export SUMO_HOME
export PATH="$SUMO_HOME/bin:$PATH"
if [[ ! -f "$SUMO_HOME/tools/traci/__init__.py" ]]; then
  echo "TraCI tools were not found under SUMO_HOME=$SUMO_HOME" >&2
  exit 1
fi
if [[ ! -f "$SUMO_HOME/tools/randomTrips.py" ]]; then
  echo "SUMO randomTrips.py was not found under SUMO_HOME=$SUMO_HOME" >&2
  exit 1
fi
if ! command -v sumo >/dev/null 2>&1; then
  echo "SUMO binary was not found on PATH after adding $SUMO_HOME/bin" >&2
  exit 1
fi
sumo --version | head -n 1

npm --prefix frontend ci
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=8192}"
export RAYON_NUM_THREADS="${RAYON_NUM_THREADS:-2}"
python -m simulation.scenarios.islamabad_pilot.experiment --scenario all
python -m pytest -c backend/pyproject.toml -q
npm --prefix frontend run lint
npm --prefix frontend run build

echo
echo "AURA setup and validation sequence completed. Review all command output above before proceeding."
echo "Start backend: source .venv/bin/activate && export SUMO_HOME=\"$(python -c 'import sumo; print(sumo.SUMO_HOME)')\" && export PATH=\"$SUMO_HOME/bin:$PATH\" && python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000"
echo "Start frontend: npm --prefix frontend run dev -- --host 127.0.0.1"
