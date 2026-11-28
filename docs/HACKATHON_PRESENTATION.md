# AURA Hackathon Presentation

## Two-minute demo flow

1. Open City Overview and identify the Peshawar Morr SUMO pilot and Hybrid data source.
2. Start a low-demand run in Intersection Lab and show vehicle/queue telemetry.
3. Switch the supported signal to adaptive mode and explain that only `210591146` is controlled.
4. Create a reversible synthetic obstruction in Alerts; show the incident and route preview.
5. Open Traveller Routes and reroute around the simulated incident.
6. Complete the labelled ambulance request/approval/activation/cancel presentation.
7. Run a fixed-versus-adaptive comparison and present only the measured SUMO values.
8. Finish in Analytics with every future CV, forecast and convoy capability explicitly labelled as preview data.

## Pitch deck outline

1. The mobility problem and pilot scope.
2. AURA's product vision across eight areas.
3. Architecture: React, FastAPI, SUMO/TraCI and geographic network data.
4. Live pilot demonstration.
5. Honest implementation status and safety boundaries.
6. Measured experiment limitations and evidence.
7. Production roadmap: geocoding, CV, forecasting, persistence and multi-signal coordination.
8. Deployment and adoption next steps.

## Implemented versus preview

Implemented: SUMO simulation lifecycle, telemetry, congestion classification, one adaptive signal, reversible obstruction, route alternatives, ambulance simulation workflow and fixed/adaptive comparison.

Preview only: city-wide coverage, CV/CCTV, trained forecasts, traveller geocoding, full 3D buildings/terrain, network-wide coordination, physical signals and VIP authorization.
