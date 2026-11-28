import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Activity, BarChart3, Bell, Building2, ChevronRight, CircleGauge,
  CloudSun, Hospital, Navigation, RotateCcw,
  Settings2, ShieldCheck, Siren, TrafficCone, Users, Zap,
} from 'lucide-react'
import {
  getPilotNetwork,
  getRouteAlternatives,
  type FixedAdaptiveComparison,
  type PilotNetwork,
  type PriorityRequestView,
  type RouteAlternatives,
} from './api/simulation'
import { MapView } from './components/MapView'
import { useSimulation } from './hooks/useSimulation'
import './App.css'

type ScreenId = 'overview' | 'explorer' | 'traveller' | 'control' | 'intersection' | 'comparison' | 'alerts' | 'analytics'
type AppMode = 'Hybrid' | 'Live simulation' | 'Demo mode'

const screens: { id: ScreenId; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'City Overview', icon: CircleGauge },
  { id: 'explorer', label: '3D City Explorer', icon: Building2 },
  { id: 'traveller', label: 'Traveller Routes', icon: Navigation },
  { id: 'control', label: 'Traffic Control', icon: TrafficCone },
  { id: 'intersection', label: 'Intersection Lab', icon: Settings2 },
  { id: 'comparison', label: 'Scenario Studio', icon: BarChart3 },
  { id: 'alerts', label: 'Alerts & Incidents', icon: Bell },
  { id: 'analytics', label: 'Analytics', icon: Activity },
]

const demoRoutes = [
  { name: 'Srinagar Highway', time: '14 min', distance: '8.4 km', load: 'Moderate', color: '#21c7a8' },
  { name: 'Kashmir Highway', time: '17 min', distance: '9.1 km', load: 'Free flow', color: '#5a9cff' },
  { name: '9th Avenue', time: '20 min', distance: '7.8 km', load: 'Heavy', color: '#f7b84b' },
]

function SourceBadge({ type = 'SYNTHETIC SIMULATION' }: { type?: 'LIVE SUMO' | 'SYNTHETIC SIMULATION' | 'DEMO DATA' }) {
  return <span className={`source-badge source-badge--${type === 'LIVE SUMO' ? 'live' : type === 'DEMO DATA' ? 'demo' : 'synthetic'}`}>{type}</span>
}

function App() {
  const simulation = useSimulation()
  const [screen, setScreen] = useState<ScreenId>('overview')
  const [mode, setMode] = useState<AppMode>('Hybrid')
  const [network, setNetwork] = useState<PilotNetwork | null>(null)
  const [networkError, setNetworkError] = useState<string | null>(null)
  const [demand, setDemand] = useState<'low' | 'medium' | 'high'>('medium')
  const [selectedSignal, setSelectedSignal] = useState<string | null>(null)
  const [selectedRoute, setSelectedRoute] = useState(0)
  const [routePreference, setRoutePreference] = useState('Fastest')
  const [routeAlternatives, setRouteAlternatives] = useState<RouteAlternatives | null>(null)
  const [routeError, setRouteError] = useState<string | null>(null)
  const [incidentActive, setIncidentActive] = useState(false)
  const [ambulanceStatus, setAmbulanceStatus] = useState('Ready')
  const [priorityRequest, setPriorityRequest] = useState<PriorityRequestView | null>(null)
  const [ambulanceError, setAmbulanceError] = useState<string | null>(null)
  const [comparison, setComparison] = useState<FixedAdaptiveComparison | null>(null)
  const [comparisonLoading, setComparisonLoading] = useState(false)
  const [resetKey, setResetKey] = useState(0)

  useEffect(() => {
    let active = true
    getPilotNetwork().then(value => active && setNetwork(value)).catch(error => active && setNetworkError(error instanceof Error ? error.message : 'Network unavailable'))
    return () => { active = false }
  }, [])

  const live = simulation.status?.running === true
  const update = simulation.update
  const metrics = update?.metrics
  const trafficLights = update?.traffic_lights ?? []
  const vehicles = update?.vehicles ?? []
  const intelligence = update?.intelligence
  const activeIncident = incidentActive || (intelligence?.active_incidents.length ?? 0) > 0
  const activeVehicles = metrics?.running_vehicle_count ?? 0
  const avgSpeed = metrics?.average_speed_mps ? (metrics.average_speed_mps * 3.6).toFixed(1) : '—'

  const rankedRoutes = useMemo(() => {
    if (routePreference === 'Least congested') return [...demoRoutes].sort((a, b) => ['Free flow', 'Moderate', 'Heavy'].indexOf(a.load) - ['Free flow', 'Moderate', 'Heavy'].indexOf(b.load))
    if (routePreference === 'Avoid incidents') return activeIncident ? [demoRoutes[1], demoRoutes[0], demoRoutes[2]] : demoRoutes
    return demoRoutes
  }, [routePreference, activeIncident])

  const resetDemo = () => {
    setSelectedRoute(0); setRoutePreference('Fastest'); setRouteAlternatives(null); setRouteError(null); setIncidentActive(false); setAmbulanceStatus('Ready'); setPriorityRequest(null); setAmbulanceError(null); setComparison(null); setResetKey(v => v + 1)
  }

  const activateIncident = async () => {
    if (live && network) {
      const edge = network.features.find(feature => feature.properties.kind === 'road')
      if (edge?.properties.kind === 'road') await simulation.activateRoadIncident(edge.properties.edge_id)
    } else {
      setIncidentActive(true)
    }
  }
  const clearIncident = async () => {
    if (live && intelligence?.active_incidents[0]) {
      await simulation.clearRoadIncident(intelligence.active_incidents[0].edge_id)
    } else {
      setIncidentActive(false)
    }
  }

  const runComparison = async () => {
    setComparisonLoading(true)
    try { setComparison(await simulation.runComparison(demand)) }
    catch { /* The simulation hook exposes the request error in the shared status toast. */ }
    finally { setComparisonLoading(false) }
  }

  const calculatePilotRoute = async () => {
    setRouteError(null)
    const route = intelligence?.priority_route_options[0]
    if (!live) {
      setRouteError('Start a pilot simulation to request a SUMO route.')
      return
    }
    if (!route) {
      setRouteError('No verified pilot route is available from the current SUMO telemetry.')
      return
    }
    try {
      setRouteAlternatives(await getRouteAlternatives(route.from_edge, route.to_edge))
    } catch (error) {
      setRouteError(error instanceof Error ? error.message : 'Could not calculate a SUMO route.')
    }
  }

  const submitAmbulanceRequest = async () => {
    setAmbulanceError(null)
    const option = intelligence?.priority_route_options[0]
    if (!live) {
      setPriorityRequest(null)
      setAmbulanceStatus('Demo request submitted · simulated only')
      return
    }
    if (!option) {
      setAmbulanceError('No supported pilot priority route is available yet.')
      return
    }
    try {
      const request = await simulation.createPriorityRequest(
        'ambulance-demo',
        option.from_edge,
        option.to_edge,
      )
      setPriorityRequest(request)
      setAmbulanceStatus(request.workflow_status)
    } catch (error) {
      setAmbulanceError(error instanceof Error ? error.message : 'Could not submit the simulated ambulance request.')
    }
  }

  const authorizeAmbulanceRequest = async () => {
    if (!priorityRequest) {
      setAmbulanceStatus('Demo request approved · simulated only')
      return
    }
    try {
      const request = await simulation.authorizePriorityRequest(
        priorityRequest.request.request_id,
        'demo-reviewer',
      )
      setPriorityRequest(request)
      setAmbulanceStatus(request.workflow_status)
      setAmbulanceError(null)
    } catch (error) {
      setAmbulanceError(error instanceof Error ? error.message : 'Could not authorize the simulated request.')
    }
  }

  const activateAmbulanceRequest = async () => {
    if (!priorityRequest) {
      setAmbulanceStatus('Demo priority active · simulated only')
      return
    }
    try {
      const request = await simulation.activatePriorityRequest(
        priorityRequest.request.request_id,
      )
      setPriorityRequest(request)
      setAmbulanceStatus(request.workflow_status)
      setAmbulanceError(null)
    } catch (error) {
      setAmbulanceError(error instanceof Error ? error.message : 'Could not activate simulated priority.')
    }
  }

  const cancelAmbulanceRequest = async () => {
    if (!priorityRequest) {
      setAmbulanceStatus('Demo priority cancelled')
      return
    }
    try {
      const request = await simulation.cancelPriorityRequest(
        priorityRequest.request.request_id,
      )
      setPriorityRequest(request)
      setAmbulanceStatus(request.workflow_status)
      setAmbulanceError(null)
    } catch (error) {
      setAmbulanceError(error instanceof Error ? error.message : 'Could not cancel simulated priority.')
    }
  }

  const overview = (
    <div className="screen-grid overview-grid">
      <section className="panel map-panel">
        <div className="panel-header">
          <div><span className="eyebrow">Digital twin</span><h2>Peshawar Morr corridor</h2></div>
          <SourceBadge type={live ? 'LIVE SUMO' : 'SYNTHETIC SIMULATION'} />
        </div>
        <MapView network={network} networkLoading={!network && !networkError} networkError={networkError} vehicles={vehicles} trafficLights={trafficLights} selectedVehicleId={null} selectedSignalId={selectedSignal} intelligence={intelligence ?? null} routeRecommendations={[]} onSelectVehicle={() => undefined} onSelectSignal={setSelectedSignal} />
        <div className="traffic-legend"><span><i className="legend-dot green" />Free flow</span><span><i className="legend-dot yellow" />Moderate</span><span><i className="legend-dot red" />Congested</span></div>
      </section>
      <aside className="overview-side">
        <div className="kpi-grid">
          <article className="kpi"><span>Active vehicles</span><strong>{live ? activeVehicles : '—'}</strong><small>{live ? 'SUMO telemetry' : 'Start a run'}</small></article>
          <article className="kpi"><span>Average speed</span><strong>{live ? avgSpeed : '—'} <em>{live ? 'km/h' : ''}</em></strong><small>{live ? 'Current snapshot' : 'Awaiting simulation'}</small></article>
          <article className="kpi"><span>Incidents</span><strong>{activeIncident ? '1' : '0'}</strong><small>Simulation / preview</small></article>
          <article className="kpi"><span>Signal mode</span><strong>{intelligence?.control_mode === 'adaptive' ? 'Adaptive' : 'Fixed'}</strong><small>1 supported signal</small></article>
        </div>
        <section className="panel feed-panel">
          <div className="panel-header"><div><span className="eyebrow">Operations feed</span><h3>Recent events</h3></div><SourceBadge /></div>
          <div className="event-list">
            {simulation.activity.slice(0, 5).map(event => <div className="event-row" key={event.id}><span className={`event-icon ${event.kind}`}><Zap size={14}/></span><div><strong>{event.label}</strong><small>{event.simulationTime === null ? 'Operator action' : `T+${Math.round(event.simulationTime)} s`}</small></div></div>)}
            {!simulation.activity.length && <div className="empty-state">No simulation events yet. Start a pilot run from Intersection Lab.</div>}
          </div>
        </section>
      </aside>
    </div>
  )

  const explorer = (
    <div className="single-layout">
      <section className="panel explorer-panel">
        <div className="panel-header"><div><span className="eyebrow">Geographic viewer</span><h2>Islamabad pilot digital twin</h2></div><div className="header-actions"><SourceBadge type={live ? 'LIVE SUMO' : 'SYNTHETIC SIMULATION'}/></div></div>
        <div className="explorer-layout"><div className="map-wrap"><MapView network={network} networkLoading={!network && !networkError} networkError={networkError} vehicles={vehicles} trafficLights={trafficLights} selectedVehicleId={null} selectedSignalId={selectedSignal} intelligence={intelligence ?? null} routeRecommendations={[]} onSelectVehicle={() => undefined} onSelectSignal={setSelectedSignal}/></div>
          <aside className="inspector"><span className="eyebrow">Selected asset</span><h3>{selectedSignal ? `Signal ${selectedSignal}` : 'Peshawar Morr'}</h3><div className="status-line"><span className="status-dot"/></div>{selectedSignal ? <><p>SUMO traffic-light node</p><dl><dt>Mode</dt><dd>{intelligence?.control_mode ?? 'Fixed time'}</dd><dt>Coverage</dt><dd>1 supported node</dd></dl></> : <p>Select a traffic-light marker to inspect the supported adaptive signal.</p>}<SourceBadge type={selectedSignal ? 'LIVE SUMO' : 'SYNTHETIC SIMULATION'}/></aside>
        </div>
      </section>
    </div>
  )

  const traveller = (
    <div className="two-column">
      <section className="panel route-search"><div className="panel-header"><div><span className="eyebrow">Journey intelligence</span><h2>Plan a route</h2></div><SourceBadge type="DEMO DATA"/></div>
        <label>Origin<input defaultValue="Peshawar Morr"/></label><label>Destination<input defaultValue="Kashmir Highway"/></label>
        <label>Preference<select value={routePreference} onChange={e => setRoutePreference(e.target.value)}><option>Fastest</option><option>Least congested</option><option>Avoid incidents</option></select></label>
        {activeIncident && <div className="warning-banner"><Siren size={16}/> Incident affects the primary corridor. A reroute preview is available.</div>}
      </section>
      <section className="panel route-results"><div className="panel-header"><div><span className="eyebrow">Route alternatives</span><h3>{routeAlternatives ? 'SUMO pilot routes' : '3 deterministic previews'}</h3></div><button className="secondary" onClick={() => void calculatePilotRoute()} disabled={!live}>Calculate SUMO route</button></div>
        {routeAlternatives ? routeAlternatives.routes.map((route, index) => <button className={`route-card ${selectedRoute === index ? 'selected' : ''}`} key={route.route_id} onClick={() => setSelectedRoute(index)}><span className="route-line" style={{background: index === 0 ? '#21c7a8' : '#5a9cff'}}/><div><strong>{route.route_id}</strong><small>{(route.distance_m / 1000).toFixed(1)} km · {route.edge_ids.length} edges</small></div><b>{Math.round(route.estimated_travel_time_s / 60)} min</b><ChevronRight size={16}/></button>) : rankedRoutes.map((route, index) => <button className={`route-card ${selectedRoute === index ? 'selected' : ''}`} key={route.name} onClick={() => setSelectedRoute(index)}><span className="route-line" style={{background: route.color}}/><div><strong>{route.name}</strong><small>{route.distance} · {route.load}</small></div><b>{route.time}</b><ChevronRight size={16}/></button>)}
        {routeError && <p className="route-error" role="alert">{routeError}</p>}
        <div className="route-map"><div className="route-path primary"/><div className="route-path secondary"/><span className="pin pin-a">A</span><span className="pin pin-b">B</span></div>
      </section>
    </div>
  )

  const control = (
    <div className="control-layout">
      <section className="panel"><div className="panel-header"><div><span className="eyebrow">Pilot corridor</span><h2>Traffic control room</h2></div><SourceBadge type={live ? 'LIVE SUMO' : 'SYNTHETIC SIMULATION'}/></div>
        <div className="signal-grid">{trafficLights.length ? trafficLights.map(signal => <button className={`signal-card ${selectedSignal === signal.traffic_light_id ? 'selected' : ''}`} key={signal.traffic_light_id} onClick={() => setSelectedSignal(signal.traffic_light_id)}><div className="signal-lights"><i/><i/><i/></div><div><strong>{signal.traffic_light_id}</strong><small>Phase {signal.phase_index + 1} · {signal.phase_remaining_s.toFixed(0)}s</small></div><span className={intelligence?.supported_signal_ids.includes(signal.traffic_light_id) ? 'supported' : 'preview'}>{intelligence?.supported_signal_ids.includes(signal.traffic_light_id) ? 'CONTROLLED' : 'PREVIEW'}</span></button>) : [0,1,2].map(i => <div className="signal-card" key={i}><div className="signal-lights"><i/><i/><i/></div><div><strong>Signal {i + 1}</strong><small>Start SUMO for live state</small></div><span className="preview">PREVIEW</span></div>)}</div>
      </section>
      <aside className="panel recommendation"><div className="panel-header"><div><span className="eyebrow">Recommended action</span><h3>Operator guidance</h3></div><ShieldCheck size={18}/></div><h4>{intelligence?.last_signal_decision?.reason ?? 'Awaiting simulation telemetry'}</h4><p>Actions are confined to the SUMO network. No physical roadside controller is connected.</p><button className="primary" onClick={() => void simulation.setControlMode(intelligence?.control_mode === 'adaptive' ? 'fixed_time' : 'adaptive')} disabled={!live || simulation.intelligencePending}>{intelligence?.control_mode === 'adaptive' ? 'Switch to fixed time' : 'Enable adaptive mode'}</button></aside>
    </div>
  )

  const intersection = (
    <div className="intersection-layout">
      <section className="panel junction-panel"><div className="panel-header"><div><span className="eyebrow">Intersection simulation</span><h2>Peshawar Morr · 210591146</h2></div><SourceBadge type={live ? 'LIVE SUMO' : 'SYNTHETIC SIMULATION'}/></div>
        <div className="junction"><span className="road road-h"/><span className="road road-v"/>{[0,1,2,3].map(i => <span key={i} className={`vehicle vehicle-${i}`}/>)}</div>
        <div className="junction-stats"><div><span>Phase</span><strong>{trafficLights[0] ? trafficLights[0].phase_index + 1 : '—'}</strong></div><div><span>Vehicles</span><strong>{live ? activeVehicles : '—'}</strong></div><div><span>Queue</span><strong>{metrics?.signal_approach_queued_vehicles ?? '—'}</strong></div></div>
      </section>
      <aside className="panel controls-panel"><div className="panel-header"><div><span className="eyebrow">Run controls</span><h3>SUMO pilot</h3></div></div>
        <label>Demand<select value={demand} onChange={e => setDemand(e.target.value as typeof demand)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
        <div className="button-row"><button className="primary" disabled={live || simulation.pendingAction !== null} onClick={() => void simulation.start(demand)}>Start simulation</button><button disabled={!live} onClick={() => void simulation.stop()}>Stop</button></div>
        <div className="control-separator"/>
        <div className="mode-toggle"><button className={intelligence?.control_mode !== 'adaptive' ? 'active' : ''} onClick={() => void simulation.setControlMode('fixed_time')} disabled={!live}>Fixed</button><button className={intelligence?.control_mode === 'adaptive' ? 'active' : ''} onClick={() => void simulation.setControlMode('adaptive')} disabled={!live}>Adaptive</button></div>
        <button className={activeIncident ? 'danger-button' : 'secondary'} onClick={() => void (activeIncident ? clearIncident() : activateIncident())}>{activeIncident ? 'Clear obstruction' : 'Activate obstruction'}</button>
        <div className="ambulance-card"><Hospital size={20}/><div><strong>Ambulance priority</strong><small>{ambulanceStatus}</small></div><SourceBadge type={priorityRequest ? 'SYNTHETIC SIMULATION' : 'DEMO DATA'}/></div>
        {ambulanceError && <p className="route-error" role="alert">{ambulanceError}</p>}
        <div className="workflow-buttons"><button onClick={() => void submitAmbulanceRequest()}>Request</button><button onClick={() => void authorizeAmbulanceRequest()} disabled={ambulanceStatus === 'Ready' || ambulanceStatus.includes('active')}>Authorize</button><button onClick={() => void activateAmbulanceRequest()} disabled={!ambulanceStatus.includes('approved') && !ambulanceStatus.includes('Approved')}>Activate</button><button onClick={() => void cancelAmbulanceRequest()} disabled={ambulanceStatus === 'Ready'}>Cancel</button></div>
      </aside>
    </div>
  )

  const comparisonScreen = (
    <div className="comparison-layout">
      <section className="panel"><div className="panel-header"><div><span className="eyebrow">Paired experiment</span><h2>Fixed time vs adaptive</h2></div><div className="header-actions"><select value={demand} onChange={e => setDemand(e.target.value as typeof demand)}><option value="low">Low demand</option><option value="medium">Medium demand</option><option value="high">High demand</option></select><button className="primary" onClick={() => void runComparison()} disabled={comparisonLoading}>{comparisonLoading ? 'Running…' : 'Run comparison'}</button></div></div>
        {comparison ? <><div className="comparison-cards">{comparison.metrics.map(metric => <article key={metric.metric}><span>{metric.label}</span><div><b>{metric.fixed_time?.toFixed(2) ?? '—'}</b><ChevronRight size={13}/><b>{metric.adaptive?.toFixed(2) ?? '—'}</b></div><small>{metric.fixed_time === null ? 'Not measured' : `${metric.absolute_difference?.toFixed(2) ?? '—'} ${metric.unit} difference`}</small></article>)}</div><p className="method-note">{comparison.methodology}</p></> : <div className="empty-comparison"><BarChart3 size={38}/><h3>No comparison run selected</h3><p>Run the existing paired SUMO experiment. Results are measured output, not projected improvements.</p></div>}
      </section>
    </div>
  )

  const alerts = (
    <div className="alerts-layout">
      <section className="panel"><div className="panel-header"><div><span className="eyebrow">Operational queue</span><h2>Alerts & incidents</h2></div><button className="primary" onClick={() => void activateIncident()}>Create simulated incident</button></div>
        <div className="incident-list">{activeIncident ? <button className="incident-row active"><span className="severity high">HIGH</span><div><strong>Obstruction · Peshawar Morr</strong><small>1 m/s reversible speed restriction · Edge-based simulation</small></div><b>Active</b></button> : <div className="empty-state">No active simulated incident.</div>}</div>
      </section>
      <aside className="panel incident-detail">      <div className="panel-header"><div><span className="eyebrow">Incident detail</span><h3>{activeIncident ? 'Synthetic obstruction' : 'No incident selected'}</h3></div><SourceBadge type={live ? 'LIVE SUMO' : 'SYNTHETIC SIMULATION'}/></div>{activeIncident ? <><p>Demonstrates how a simulated obstruction propagates through route and intersection views.</p><button className="secondary" onClick={() => void clearIncident()}>Clear obstruction</button></> : <p>Select or create an incident to inspect its simulated impact.</p>}</aside>
    </div>
  )

  const analytics = (
    <div className="analytics-layout">
      <section className="panel chart-panel"><div className="panel-header"><div><span className="eyebrow">Traffic analytics</span><h2>Network performance</h2></div><SourceBadge type="DEMO DATA"/></div>
        <div className="chart-controls"><select value={demand} onChange={e => setDemand(e.target.value as typeof demand)}><option value="low">Low demand</option><option value="medium">Medium demand</option><option value="high">High demand</option></select><span>Illustrative 60-minute window</span></div>
        <div className="line-chart"><div className="chart-grid"/><svg viewBox="0 0 700 220" preserveAspectRatio="none"><polyline points="0,170 60,150 120,158 180,125 240,138 300,92 360,110 420,74 480,88 540,48 600,72 700,38" fill="none" stroke="#21c7a8" strokeWidth="4"/><polyline points="0,185 60,178 120,172 180,150 240,160 300,132 360,145 420,118 480,130 540,95 600,108 700,82" fill="none" stroke="#5a9cff" strokeWidth="3" strokeDasharray="8 8"/></svg><div className="chart-axis"><span>60m ago</span><span>45m</span><span>30m</span><span>15m</span><span>Now</span></div></div>
      </section>
      <aside className="panel preview-stack"><h3>Preview intelligence</h3><article><span><Users size={16}/></span><div><strong>Vehicle detection</strong><small>Demo CV adapter · no model connected</small></div></article><article><span><CloudSun size={16}/></span><div><strong>Congestion forecast</strong><small>Illustrative rolling baseline</small></div></article><article><span><ShieldCheck size={16}/></span><div><strong>VIP convoy workflow</strong><small>Concept preview · simulated only</small></div></article></aside>
    </div>
  )

  const content: Record<ScreenId, ReactNode> = { overview, explorer, traveller, control, intersection, comparison: comparisonScreen, alerts, analytics }

  return (
    <div className="aura-shell" key={resetKey}>
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><i/><i/><i/></span><div><strong>AURA</strong><small>Urban response</small></div></div>
        <nav aria-label="Primary navigation">{screens.map(item => { const Icon = item.icon; return <button key={item.id} className={screen === item.id ? 'active' : ''} onClick={() => setScreen(item.id)}><Icon size={18}/><span>{item.label}</span></button> })}</nav>
        <div className="sidebar-footer"><span className={`connection-dot ${live ? 'online' : ''}`}/><div><strong>{live ? 'SUMO connected' : 'Simulation standby'}</strong><small>{live ? 'Live telemetry' : 'No active run'}</small></div></div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div><span className="context">Islamabad · Peshawar Morr</span><h1>{screens.find(item => item.id === screen)?.label}</h1></div>
          <div className="top-actions"><select aria-label="Data mode" value={mode} onChange={e => setMode(e.target.value as AppMode)}><option>Hybrid</option><option>Live simulation</option><option>Demo mode</option></select><button className="reset-button" onClick={resetDemo}><RotateCcw size={15}/>Reset demo</button><div className="operator">OP</div></div>
        </header>
        <div className="mode-strip"><span className="mode-label">{mode}</span><span>{live ? 'SUMO run active' : simulation.serviceState === 'ready' ? 'Backend connected · simulation stopped' : 'Backend unavailable'}</span><span className="prototype">Prototype · no roadside control</span></div>
        <div className="content">{content[screen]}{simulation.error && <div className="error-toast">{simulation.error}</div>}</div>
      </main>
    </div>
  )
}

export default App
