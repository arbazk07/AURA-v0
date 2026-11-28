# AURA Frontend

This is the React + TypeScript + Vite frontend for AURA, an urban traffic-intelligence and simulation prototype.

## Requirements

- Node.js 22.17.0 or newer (the locked Cesium package declares this minimum).
- npm.
- The AURA FastAPI backend running at `http://127.0.0.1:8000` for live simulation data.

## Install and run

From the repository root:

```bash
npm --prefix frontend ci
npm --prefix frontend run dev -- --host 127.0.0.1
```

Open <http://127.0.0.1:5173>. The Vite development server proxies `/api` requests and WebSocket connections to the backend on port 8000.

## Checks

```bash
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Current implementation

The existing frontend is a single operations dashboard. It includes a Cesium-based pilot map with a vector fallback, SUMO vehicle and signal telemetry, simulation controls, congestion and incident panels, route recommendations, ambulance-priority workflow controls, and fixed-time-versus-adaptive comparison UI.

The complete AURA concept describes eight product areas. Those are future UI expansion targets; do not describe them as completed screens until they are implemented. Any preview driven by local fixtures must have an explicit Demo / Simulated data indicator.

## Notes

- Frontend dependencies are locked in `package-lock.json`; use `npm ci` rather than modifying package versions ad hoc.
- The Cesium assets are copied into the production bundle through `vite.config.ts`.
- OSM map imagery requires network access and attribution.
- The frontend does not currently contain an independent route/geocoding provider or a production backend URL configuration. Deployment work must add and document the correct API base URL and WebSocket URL handling.
