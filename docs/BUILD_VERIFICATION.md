# Build Verification

Environment:
- Windows
- Python 3.12
- Node.js 24.13.1
- npm 11.11.1
- Eclipse SUMO 1.18.0
- PyOsmium 4.0.0

Verified:
- `npm --prefix frontend ci` — passed.
- `npm --prefix frontend run lint` — passed with `NODE_OPTIONS=--max-old-space-size=8192`.
- `npm --prefix frontend run build` — passed once with the production bundle.
- Full pytest suite — 101 passed, 1 deprecation warning.
- Pilot generation for low, medium and high — passed.
- Low, medium and high demand runs completed as synthetic SUMO output.
- `GET /api/health` — returned `{"status":"ok"}`.
- `GET /api/simulation/scenarios` — reported low, medium and high for the Islamabad pilot.
- Low-demand simulation start, metrics and stop — passed.

Notes:
- The Cesium/Vite build and dev optimizer are memory-heavy on some Windows hosts; use a larger Node heap.
- A second build attempt was interrupted by a host native allocation failure after prior successful build evidence.
