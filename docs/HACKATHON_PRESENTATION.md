# AURA Hackathon Presentation

## Deliverables

- [Pitch deck](presentation/AURA_Hackathon_Pitch.pptx)
- [System architecture diagram](architecture/AURA_system_architecture.svg)

The deck embeds screenshots captured from the running AURA interface. The demo
script below is paced for a two-minute recording; the on-stage walkthrough can
expand the same sequence to the five-minute pitch slot. Comparison values are
one measured low-demand paired run and are not a performance claim.

## Two-minute recorded demo script

| Time | Screen and action | Narration |
| --- | --- | --- |
| 0:00–0:12 | City Overview | “AURA is a traffic-operations prototype for the Peshawar Morr pilot in Islamabad. This map uses the supplied SUMO network and labels the current data source; it is not a live city feed.” |
| 0:12–0:25 | 3D City Explorer | “The geographic view combines the pilot roads with simulation telemetry. Where WebGL is unavailable, the same network remains inspectable in the 2D vector fallback.” |
| 0:25–0:42 | Intersection Lab; select High demand, start | “We can start a reproducible SUMO run and see vehicle, queue and signal telemetry arrive through the API stream.” |
| 0:42–0:56 | Traffic Control; switch fixed/adaptive | “The adaptive controller is bounded to one topology-checked signal, ID 210591146. These are simulation commands only; no roadside equipment is connected.” |
| 0:56–1:10 | Alerts & Incidents; create then clear obstruction | “An operator can add and clear a reversible simulated speed restriction and inspect its effects in the incident and route views.” |
| 1:10–1:24 | Traveller Routes; calculate/select route | “Route alternatives come from the SUMO road graph when the simulation is running. The selectable city-style route cards are clearly marked demo data when it is stopped.” |
| 1:24–1:39 | Intersection Lab; request, authorize, activate, cancel | “The ambulance workflow demonstrates request, review, activation and cancellation inside the simulation. The reviewer is not authenticated and the request is not sent to emergency services.” |
| 1:39–1:52 | Scenario Studio; show a completed comparison | “This paired experiment reports measured SUMO outputs. One run per mode is exploratory, so we do not claim a general traffic improvement.” |
| 1:52–2:00 | Analytics | “Camera detection, forecasts and convoy coordination remain labelled previews. AURA’s next step is validation with authorized local partners and calibrated data.” |

## Five-minute presentation walkthrough

1. **Problem and scope (0:00–0:35):** Explain that the target is safer,
   better-informed traffic operations. Keep the claim local to a selected
   Islamabad pilot corridor; do not state unsupported congestion or safety
   statistics.
2. **Product (0:35–1:10):** Show the Overview and Explorer, then briefly name
   the eight areas: City Overview, 3D City Explorer, Traveller Routes, Traffic
   Control, Intersection Lab, Scenario Studio, Alerts & Incidents, and
   Analytics.
3. **Live simulation (1:10–2:10):** Start a demand profile, show moving SUMO
   vehicles, metrics and traffic-light state, then toggle fixed/adaptive mode.
   State the one-signal limit and simulation-only safety boundary.
4. **Operations workflow (2:10–3:10):** Create and clear an obstruction,
   request connected route alternatives, and run the complete ambulance
   request/authorization/activation/cancellation sequence.
5. **Evidence and limits (3:10–4:00):** Show the paired comparison's actual
   values and its single-seed methodology. Separate measured output from
   forecasts and demo fixtures.
6. **Impact and roadmap (4:00–5:00):** Describe intended benefits without
   claiming they have been measured. Present the steps to calibrated demand,
   repeated experiments, multiple supported signals, authenticated operator
   roles, and an authorized deployment partner.

Reserve the following two-minute Q&A for questions about the selected pilot,
SUMO reproducibility, controller bounds, data provenance, and deployment.

## Real functionality versus previews

| Capability | Status | What is actually present |
| --- | --- | --- |
| Pilot scenario lifecycle | Implemented | Start, status, streaming telemetry, stop and reset against the local SUMO/TraCI process. |
| Traffic observations | Implemented | SUMO vehicle, signal and metric snapshots plus congestion classification. |
| Adaptive signal | Implemented, bounded | Simulation-only controller for signal `210591146`; not a field command or network-wide optimizer. |
| Incidents | Implemented, simulated | Reversible edge speed restriction; not a full closure or lane-blocking model. |
| Route alternatives | Implemented, simulated | Connected route recommendations over the pilot SUMO graph; no geocoding or automatic traveller rerouting. |
| Ambulance priority | Implemented, simulated | Request, authorization, activation and cancellation; reviewer identity is not verified. |
| Fixed/adaptive comparison | Implemented, measured | Paired SUMO experiment and API/UI results; a single run is not evidence of general performance. |
| Basemap and digital twin | Implemented, limited | OSM-derived pilot geometry and Cesium geographic view with a local vector fallback; no full-city 3D buildings. |
| Vehicle detection / CCTV | Preview only | Deterministic UI concept; no camera source or CV model is connected. |
| Congestion forecasting | Preview only | Illustrative UI chart; no trained or validated forecasting service. |
| VIP convoy coordination | Preview only | Concept workflow only; no real convoy or authorization integration. |
| Citywide coordination / real signals | Not implemented | No multi-corridor controller or physical roadside integration. |

## Demonstration checklist

- [ ] Start the backend and frontend using the README instructions.
- [ ] Confirm `/api/health` reports `ok` and the UI reports backend connected.
- [ ] Generate the low, medium and high pilot demand profiles if they are absent.
- [ ] Start a SUMO run and confirm vehicles, signal states and metrics change.
- [ ] Change demand between runs; stop the active run before starting another.
- [ ] Toggle fixed and adaptive control and state the one-signal limit.
- [ ] Create and clear a simulated obstruction.
- [ ] Calculate/select connected SUMO route alternatives.
- [ ] Complete ambulance request, authorize, activate and cancel.
- [ ] Run and label the fixed/adaptive comparison; present actual values only.
- [ ] Show the DEMO DATA labels in Analytics and explain their provenance.
- [ ] Confirm the map works with WebGL; if it does not, explain the vector fallback.
- [ ] Do not claim live CCTV, validated predictions, real emergency coordination,
  field signal control, citywide coverage or a hosted deployment.

## Deployment and recording status

No public deployment is configured. The backend owns SUMO state in a
process-local manager; a future hosted instance must provide SUMO, generated
pilot files and exactly one simulation-owning backend process. Until that is
implemented and tested, record the demo locally and do not publish a deployment
URL. The two-minute script is ready; a recorded video has not been produced.
