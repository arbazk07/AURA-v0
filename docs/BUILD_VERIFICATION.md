# AURA QA and build verification

## Environment

Verification was performed on Windows with Python 3.12.6, Node.js 24.13.1,
npm 11.11.1, Eclipse SUMO 1.18.0, and PyOsmium 4.0.0. The Python virtual
environment was configured with `SUMO_HOME` and SUMO's `bin` directory on
`PATH`.

## Automated checks

- `npm --prefix frontend ci` — passed from the lockfile.
- `npm --prefix frontend run lint` — passed.
- `RAYON_NUM_THREADS=2 npm --prefix frontend run build` (with the Windows
  equivalent environment variable) — passed. Vite reports a large JavaScript
  chunk (about 4.47 MB before gzip); code splitting remains a future
  optimization, not a build failure. Bounding native build parallelism avoids
  intermittent Windows resource-allocation failures on this host.
- `python -m pytest -c backend/pyproject.toml -q` — 101 passed, one upstream
  Starlette/httpx deprecation warning.
- Focused comparison-methodology test — passed. It verifies the displayed
  experimental description names the actual selected demand profile.
- Islamabad pilot demand generation — low, medium, and high profiles generated
  successfully from the checked-in network.

The previously published public baseline was cloned into a separate temporary
directory before the current QA fixes. It passed dependency installation,
demand generation, backend tests, frontend lint/build, API health, simulation
start/stop, and WebSocket updates.

The current public milestone was also cloned into a separate temporary
directory at commit `325dd27`. In that clone, Python dependencies, npm
dependencies, all low/medium/high demand profiles, `101` backend tests, frontend
lint, and the production build passed. The setup scripts now bound native
frontend build parallelism to two threads to improve reproducibility on
memory-constrained Windows hosts.

## Browser and workflow verification

The local application was exercised at desktop and 390 × 844 mobile
viewports. All eight areas were opened, and mobile navigation/layout produced
no horizontal document overflow:

1. City Overview
2. 3D City Explorer
3. Traveller Routes
4. Traffic Control
5. Intersection Lab
6. Scenario Studio
7. Alerts & Incidents
8. Analytics

Actual application screenshots were captured during browser QA. The pitch deck
embeds actual application screenshots; it does not use generated concept art.
The map rendered with Cesium and OpenStreetMap tiles in the test browser. A
Cesium terrain-outline warning is non-fatal; there were no page JavaScript
errors in the final screen-navigation pass.

Verified end-to-end workflows:

- Start and stop the Islamabad SUMO pilot; select demand; observe vehicle,
  signal, and metric telemetry.
- Switch fixed/adaptive operation for the supported signal.
- Create and clear a simulated obstruction.
- Request connected SUMO route alternatives.
- Submit, authorize, activate, and cancel an ambulance-priority request.
- Switch Hybrid, Live Simulation, and Demo modes.
- Run a paired fixed/adaptive comparison and display measured output.

The comparison example recorded in the pitch deck is one paired low-demand
trial using the same seed and 1,800 simulated seconds. It is exploratory output,
not a validated or general performance claim.

## Presentation deliverables

- [Pitch deck](presentation/AURA_Hackathon_Pitch.pptx) — 10-slide PowerPoint
  with screenshots captured from the running application.
- [Architecture diagram](architecture/AURA_system_architecture.svg) — current
  simulation boundary and clearly separated previews/future integrations.
- [Presentation guide](HACKATHON_PRESENTATION.md) — two-minute narration,
  walkthrough, implementation-status inventory, and demo checklist.

## Limitations and deployment

- No public deployment is configured or claimed. SUMO state is process-local;
  hosting requires a SUMO-capable environment, generated pilot files, and one
  simulation-owning API worker.
- The map depends on external OpenStreetMap tiles; the pilot geometry and
  vector fallback are local.
- Traveller demo alternatives and Analytics fixtures are labelled demo data.
  Camera ingestion, computer vision, validated forecasting, full-city
  coordination, and physical signal control are not implemented.
- The demo script is ready, but a recorded demo video has not been produced.
