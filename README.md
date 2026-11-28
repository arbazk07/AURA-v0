# AURA — AI Urban Response & Adaptation

**Predict. Navigate. Simulate. Optimize.**

AURA is an urban-traffic intelligence and traffic-management prototype focused on a selected Peshawar Morr corridor in Islamabad, Pakistan. The current implementation combines a React/TypeScript control-room dashboard, a FastAPI API, a SUMO/TraCI traffic simulation, an OSM-derived pilot road network, congestion and incident analysis, route recommendations, a limited adaptive-signal experiment, an ambulance-priority simulation workflow, and a fixed-time-versus-adaptive comparison endpoint.

> **Important scope statement:** AURA currently operates on a selected simulation network with synthetic passenger-car demand. It is not connected to Islamabad traffic cameras, government traffic feeds, real roadside controllers, or a live city-wide traffic-control system. Any future UI-only feature preview must be visibly marked as **Demo / Simulated** until its real backend integration has been completed and verified.

## Documentation

- [Setup and troubleshooting](docs/SETUP_AND_TROUBLESHOOTING.md)
- [Architecture](docs/architecture.md)
- [System architecture diagram](docs/architecture/AURA_system_architecture.svg)
- [SUMO setup](docs/simulation-setup.md)
- [OSM-to-SUMO pipeline](docs/osm-to-sumo.md)
- [Build verification](docs/BUILD_VERIFICATION.md)
- [Pitch deck](docs/presentation/AURA_Hackathon_Pitch.pptx)
- [Two-minute script, full walkthrough and demo checklist](docs/HACKATHON_PRESENTATION.md)

## Current product status

### Implemented in the current codebase

- A polished eight-area control-room interface: City Overview, 3D City Explorer, Traveller Routes, Traffic Control, Intersection Lab, Scenario Studio, Alerts & Incidents, and Analytics.
- Hybrid/Live/Demo data-mode selector, resettable demo state, per-panel source badges and explicit prototype messaging.

- React 19, TypeScript, Vite 8, CesiumJS, and Lucide React frontend.
- FastAPI backend with Pydantic request/response schemas and a WebSocket simulation stream.
- SUMO/TraCI simulation integration and a checked-in synthetic grid scenario.
- A generated OSM-derived Peshawar Morr pilot network. The supplied network metadata describes 2,066 directed passenger-road edges, 897 junctions, and nine SUMO signal nodes, with eight signals inside the selected pilot boundary.
- Synthetic `low`, `medium`, and `high` passenger-demand generation code.
- Simulation telemetry for vehicles, traffic lights, and metrics.
- Congestion classification from SUMO observations.
- A simulation-only speed restriction for an incident/obstruction test. This is not a full road closure or lane-blocking model.
- Route recommendations over the pilot road graph using simulation speeds where available. Routes are recommendations; the current workflow does not automatically reroute a traveller's active journey.
- Bounded adaptive timing at one supported signal (`210591146`). The current controller does not represent network-wide signal coordination or field control.
- An ambulance-priority request/authorize/activate/cancel workflow in simulation. The reviewer identity is not verified by a real authentication system.
- A fixed-time-versus-adaptive comparison endpoint and UI panel. Its experimental scope is limited and requires repeated runs before making performance claims.
- A Cesium map with a vector fallback for environments where the 3D viewer cannot initialize.

### Not implemented as real backend capabilities

- Live CCTV or traffic-camera ingestion.
- YOLO/OpenCV vehicle detection and tracking.
- A trained or validated traffic-prediction model.
- Full Islamabad road-network simulation.
- City-wide or multi-intersection adaptive signal coordination.
- Physical traffic-controller integration.
- Real emergency-service or VIP/convoy authorization and coordination.
- Verified user accounts, role-based authorization, or database persistence.
- Full route planning from arbitrary addresses with live geocoding and automatic journey rerouting.
- 3D building/terrain coverage for the full city.

The frontend provides eight navigable areas: City Overview, 3D City Explorer, Traveller Routes, Traffic Control, Intersection Lab, Scenario Studio, Alerts & Incidents, and Analytics. Live pilot functions use the FastAPI/SUMO backend; city-wide and future intelligence widgets use clearly labelled preview fixtures.

## Repository structure

```text
AURA/
├── backend/                 FastAPI application, schemas, dependency metadata
├── frontend/                React, TypeScript, Vite, CesiumJS dashboard
├── simulation/              SUMO/TraCI runtime, telemetry, traffic logic
│   ├── scenarios/synthetic/ Checked-in small synthetic grid
│   └── scenarios/islamabad_pilot/ Demand experiment and comparison code
├── routing/                 Traffic-aware route recommendation logic
├── scripts/osm/             OSM filtering, network build and validation pipeline
├── data/generated/pilot_a/  Supplied pilot SUMO network and validation reports
├── tests/                   API, schemas, intelligence and integration tests
├── simulation/tests/        Simulation tests
├── scripts/osm/tests/       OSM pipeline tests
└── docs/                    Architecture, setup, verification and presentation
```

The archive does **not** contain the original `data/osm/extracts/` source extracts. The prebuilt pilot network under `data/generated/pilot_a/` is included, so the pilot demand experiment can be generated from that network without rebuilding the network from the original PBF input. Rebuilding the OSM-to-SUMO network from source requires obtaining the source extract separately and documenting its source/date/licence.

## Runtime requirements

| Tool | Required version / configuration | Why |
|---|---|---|
| Python | Python 3.11 or 3.12 (tested) | Backend, simulation and experiment tooling; the pinned Windows PyOsmium extra is not tested on newer Python versions |
| Node.js | 22.17.0 or newer | The locked Cesium package declares Node `>=22.17.0`; Vite 8 itself requires `^20.19.0 || >=22.12.0` |
| npm | npm bundled with a compatible Node release | Install exactly from `frontend/package-lock.json` |
| SUMO | 1.18.0 through the declared `eclipse-sumo` extra | Binary, `randomTrips.py`, TraCI and SUMO tools |
| Internet | Needed for dependency installation and external map tiles | The core pilot network is checked in; the map basemap is externally served |

Do not casually upgrade SUMO or the frontend toolchain during a visual-polish pass. Change one dependency group at a time, update the relevant lock/metadata, and rerun the complete checks.

## Recommended clean setup

The repository includes convenience setup scripts. They create a local Python virtual environment, install the declared backend extras, generate the three pilot-demand profiles, install the locked frontend dependencies, lint/build the frontend, and run the backend/simulation tests.

### Windows PowerShell

From the repository root:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\dev\setup_windows.ps1
```

### macOS / Linux

From the repository root:

```bash
chmod +x scripts/dev/setup_unix.sh
./scripts/dev/setup_unix.sh
```

The scripts require Python 3.11 or 3.12, Node.js 22.17+ and access to the package registries. SUMO is installed into the Python virtual environment from the pinned optional dependency. The setup script exports `SUMO_HOME`, adds the SUMO `bin` directory to `PATH`, and configures a Node heap suitable for the Cesium production build.

If you prefer manual setup, see [docs/SETUP_AND_TROUBLESHOOTING.md](docs/SETUP_AND_TROUBLESHOOTING.md).

## Run the application

Open two terminals from the repository root.

**Terminal 1 — backend:**

Windows:

```powershell
.\.venv\Scripts\Activate.ps1
$env:SUMO_HOME = (& python -c "import sumo; print(sumo.SUMO_HOME)").Trim()
$env:Path = "$env:SUMO_HOME\bin;$env:Path"
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

macOS / Linux:

```bash
source .venv/bin/activate
export SUMO_HOME="$(python -c 'import sumo; print(sumo.SUMO_HOME)')"
export PATH="$SUMO_HOME/bin:$PATH"
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify the backend at <http://127.0.0.1:8000/api/health>.

**Terminal 2 — frontend:**

```bash
npm --prefix frontend run dev -- --host 127.0.0.1
```

Open <http://127.0.0.1:5173>. Vite proxies `/api` HTTP requests and WebSocket traffic to the backend at `127.0.0.1:8000`. For the strongest demo, run the pilot demand preparation first; the map can fall back to its vector road renderer if WebGL or external map tiles are unavailable.

## Generate the Islamabad pilot demand

The generated demand files are intentionally not checked in by default. The API only advertises the Islamabad pilot demand levels once their generated SUMO configuration files and route inputs exist.

After installing SUMO and setting `SUMO_HOME`, run:

```bash
python -m simulation.scenarios.islamabad_pilot.experiment --scenario all
```

This creates the low, medium and high synthetic demand outputs below:

```text
data/generated/islamabad_pilot_experiment/
├── islamabad-passenger-fixed.net.xml
├── signal-inventory.json
├── low/
├── medium/
└── high/
```

The command also runs the three configured SUMO experiments and writes their `results.json` files. If you only need to prepare one profile, replace `all` with `low`, `medium`, or `high`. The code reads its settings from `simulation/scenarios/islamabad_pilot/demand.toml`.

## API overview

Base URL: `http://127.0.0.1:8000`

- `GET /api/health`
- `GET /api/simulation/scenarios`
- `GET /api/simulation/network`
- `GET /api/simulation/status`
- `POST /api/simulation/start`
- `POST /api/simulation/step`
- `POST /api/simulation/stop`
- `GET /api/simulation/vehicles`
- `GET /api/simulation/traffic-lights`
- `GET /api/simulation/metrics`
- `GET /api/simulation/intelligence`
- `POST /api/simulation/intelligence/control-mode`
- `POST /api/simulation/intelligence/incidents`
- `DELETE /api/simulation/intelligence/incidents/{edge_id}`
- `POST /api/simulation/intelligence/routes`
- `POST /api/simulation/intelligence/priority-requests`
- `POST /api/simulation/intelligence/priority-requests/{request_id}/authorize`
- `POST /api/simulation/intelligence/priority-requests/{request_id}/activate`
- `DELETE /api/simulation/intelligence/priority-requests/{request_id}`
- `POST /api/simulation/comparison`
- `WS /api/simulation/ws?interval_seconds=1`

See the source schemas in `backend/app/schemas/` and route implementation in `backend/app/routers/simulation.py` for the exact payload contracts.

## Validation commands

Run from the repository root after setup and demand generation:

```bash
# Backend, simulation and OSM pipeline tests
python -m pytest -c backend/pyproject.toml -q

# Frontend static checks and production bundle
npm --prefix frontend run lint
npm --prefix frontend run build
```

Use these checks before publishing a change. If a test requires unavailable system tooling, report it as skipped with the reason; do not report a partial run as a complete pass.

## External libraries, data and attribution

The current source uses and should disclose at least the following:

- **Frontend:** React, React DOM, TypeScript, Vite, CesiumJS, Lucide React, and the Vite Cesium static-asset copy plugin.
- **Backend:** FastAPI, Pydantic, Uvicorn, and PyProj.
- **Simulation:** Eclipse SUMO 1.18.0 and its TraCI/SUMO toolchain.
- **Geospatial processing:** PyOsmium (`osmium`) for OSM PBF processing and the OSM-to-SUMO scripts.
- **Routing/metrics:** the project's Python graph/routing and simulation code.
- **Map data/imagery:** OpenStreetMap-derived pilot-network data and OpenStreetMap map imagery. Retain visible attribution and comply with the relevant data/tile usage terms.

The current runtime does not call a live government traffic API, CCTV provider, Google Maps API, or external AI inference API. If a future change introduces an external service, model, SDK, tile provider, video sample, or dataset, update this section and record its source, licence/terms, token requirements, and whether data leaves the user's machine.

## Deployment status

AURA is not currently deployed. The API owns SUMO state in a single process, so a deployment must use a SUMO-capable host with one backend worker and persistent access to generated scenario files. Do not treat the Vite development server or `vite preview` as a production deployment.

## Safety, provenance and demo presentation

- Keep all traffic signal and priority actions inside SUMO or a clearly labeled frontend demo state. Do not connect the prototype to physical roadside signal hardware.
- Label synthetic simulation data as **Simulation** and fixture/mock values as **Demo data**.
- Do not claim that an uploaded file was processed by YOLO unless a real CV pipeline actually ran and returned detections.
- Do not claim that an AI model predicts future traffic unless a model or documented prediction method actually produced the result.
- Do not display fabricated comparison results as measured SUMO outcomes.
- The ambulance workflow's reviewer-name field is not identity verification or real emergency-service authorization.
- Preserve OpenStreetMap attribution wherever its data or imagery is displayed.

## Presentation and deployment

The [pitch deck](docs/presentation/AURA_Hackathon_Pitch.pptx) includes actual
screenshots of the running interface and measured pilot-comparison output.
The [presentation guide](docs/HACKATHON_PRESENTATION.md) contains a timed
two-minute recording script, a five-minute walkthrough, the real-versus-preview
inventory, and a demonstration checklist. A recorded demo video is not yet
available.

AURA has no hosted deployment. Use the local startup steps above for a
demonstration; hosting requires a SUMO-capable environment and one backend
worker because simulation state is process-local.

## Final implementation status

AURA's local hackathon implementation is complete and ready to demonstrate
from a fresh clone. The published milestone includes the eight-screen React
interface, FastAPI/SUMO backend, reproducible Islamabad pilot profiles,
WebSocket telemetry, routes, incidents, bounded adaptive-signal control,
ambulance-priority workflow, measured fixed-versus-adaptive comparison, visual
QA assets, a 10-slide pitch deck, an architecture diagram, and a timed
presentation guide.

Verified at commit `fe4d79f93c41d7eb17630e8b95983be7b493d0c9`:

- Clean-clone Python and npm dependency installation.
- Low, medium, and high pilot-demand generation.
- 101 passing backend/simulation tests with one upstream dependency
  deprecation warning.
- Frontend lint and production build.
- Desktop and 390 × 844 mobile browser verification of all eight areas.
- API health and local backend startup.
- No hosted deployment or recorded demo video.

The remaining development scope is real CCTV/CV integration, validated traffic
prediction, repeated seeded comparison trials, authenticated emergency roles,
citywide and physical signal coordination, broader 3D buildings/terrain,
bundle code splitting, and a SUMO-capable hosted deployment. These items are
not present in the current implementation and must not be represented as live
or production capabilities.
