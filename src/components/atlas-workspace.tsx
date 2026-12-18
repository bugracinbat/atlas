"use client";
import { useMemo,useRef,useState } from "react";
import dynamic from "next/dynamic";
import { clampZoom, ZOOM_LIMITS } from "@/src/geospatial/sphere";
import { Anchor, ArrowDownRight, ArrowUpRight, ChartNoAxesColumnIncreasing, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Compass, Crosshair, Earth, FlaskConical, Globe2, Layers, Map, MapPin, Minus, Plus, Search, Settings2, Ship, TrainFront, Zap } from "lucide-react";
import {GlobeErrorBoundary} from "./globe-error-boundary";
import {FlagshipDemo} from "./flagship-demo";
import { WorkspaceLibrary } from "./workspace-library";
import {restoredSchedules,type WorkspaceSnapshot,type SavedAnalysis} from "@/src/domain/workspace";
import {useNetworkAnalysis} from "../hooks/use-network-analysis";
import { NetworkAnalytics } from "./network-analytics";
import {coordinateId,pathSegments,type NetworkScope,type NetworkEvidence} from "@/src/domain/network";
import { TemporalExplorer } from "./temporal-explorer";
import { clampYear,demoSchedules,stageLabels,temporalAssets,temporalState,type Schedule,type Schedules,type TemporalMode } from "@/src/domain/temporal";
import { SimulationWorkbench,type AnalysisHandle } from "./simulation-workbench";
import { CorridorBuilder } from "./corridor-builder";
import { corridorAsset,corridorLimits,corridorPreview,emptyCorridor,toDraft,validateCorridor,waypointDraft,type Corridor,type CorridorDraft } from "@/src/domain/corridors";
import { CountryIntelligence } from "./country-intelligence";
import { countryProvider, countrySources, type CountryOverlay } from "@/src/domain/countries";
import { countryName } from "@/src/geospatial/countries";
import { TransportNetwork } from "./transport-network";
import { transportAssets,matchesTransport,type TransportModeFilter,type TransportLifecycleFilter } from "@/src/domain/transport";
import { EnergyNetwork } from "./energy-network";
import { energyAssets,matchesEnergy,type CommodityFilter,type EnergyStatusFilter } from "@/src/domain/energy";
import { AssetCatalog } from "./asset-catalog";
import { builtInAssets, categoryLabels, evidenceLabels, filterAssets, visibleAssets, type Asset, type StatusFilter } from "@/src/domain/assets";
import { MapPreview } from "./map-preview";
import { IconButton, RangeField, SectionHeading, StatusBadge, Toggle } from "./ui";
import { calculateThroughput, defaultLayers, hubs, layers, scenarioBounds, type Coordinates, type LayerSettings, type ScenarioInput } from "@/src/domain/scenario";

const GlobeViewport = dynamic(() => import("./globe-viewport"), { ssr: false, loading: () => <div className="globe-loading" role="status">Loading globe…</div> });
const layerIcons = { energy: Zap, rail: TrainFront, maritime: Ship, ports: Anchor, boundaries: Map };
const initialInput: ScenarioInput = {capacity:20,utilization:75};
export function AtlasWorkspace() {
  const analysisRef=useRef<AnalysisHandle>(null);
  const [initialAnalysis,setInitialAnalysis]=useState<SavedAnalysis>();
  const [restoreKey,setRestoreKey]=useState(0);
  const [demoToken,setDemoToken]=useState(0);
  const [guideReset,setGuideReset]=useState(0);
  const [storageBusy,setStorageBusy]=useState(false);
  const [layerSettings,setLayerSettings]=useState<LayerSettings>(defaultLayers);
  const [search,setSearch]=useState("");
  const [selectedId,setSelectedId]=useState("baku");
  const [countryId,setCountryId]=useState("792");
  const [countryMode,setCountryMode]=useState(false);
  const [overlay,setOverlay]=useState<CountryOverlay>("none");
  const pickCountry=(id:string)=>{setCountryId(id);setCountryMode(true);setPicking(false);};
  const [imported,setImported]=useState<Asset[]>([]);
  const [statusFilter,setStatusFilter]=useState<StatusFilter>("all");
  const [commodity,setCommodity]=useState<CommodityFilter>("all");
  const [energyLifecycle,setEnergyLifecycle]=useState<EnergyStatusFilter>("all");
  const [transportEnabled,setTransportEnabled]=useState(false);
  const [transportMode,setTransportMode]=useState<TransportModeFilter>("all");
  const [transportLifecycle,setTransportLifecycle]=useState<TransportLifecycleFilter>("all");
  const [corridors,setCorridors]=useState<Corridor[]>([]);
  const [draft,setDraft]=useState<CorridorDraft|null>(null);
  const [editingId,setEditingId]=useState<string|null>(null);
  const [picking,setPicking]=useState(false);
  const nextCorridor=useRef(1);
  const [year,setYear]=useState(2035);
  const [temporalMode,setTemporalMode]=useState<TemporalMode>("catalog");
  const [schedules,setSchedules]=useState<Schedules>(demoSchedules);
  const setMode=(mode:TemporalMode)=>{setTemporalMode(mode);setYear(current=>clampYear(current,mode));};
  const saveSchedule=(id:string,schedule:Schedule)=>setSchedules(current=>({...current,[id]:schedule}));
  const clearSchedule=(id:string)=>setSchedules(current=>Object.fromEntries(Object.entries(current).filter(([key])=>key!==id)));
  const assets=useMemo(()=>[...builtInAssets,...energyAssets,...transportAssets,...imported,...corridors.map(corridorAsset)],[imported,corridors]);
  const visible=useMemo(()=>visibleAssets(temporalAssets(assets,temporalMode,year,schedules),layerSettings,statusFilter).filter(asset=>matchesEnergy(asset,commodity,energyLifecycle)&&matchesTransport(asset,transportEnabled,transportMode,transportLifecycle)),[assets,layerSettings,statusFilter,commodity,energyLifecycle,transportEnabled,transportMode,transportLifecycle,temporalMode,year,schedules]);
  const [networkScope,setNetworkScope]=useState<NetworkScope>("transport");
  const [networkEvidence,setNetworkEvidence]=useState<NetworkEvidence>("hypothetical");
  const [networkOrigin,setNetworkOrigin]=useState(coordinateId(hubs[0].coordinates));
  const [networkDestination,setNetworkDestination]=useState(coordinateId(hubs.at(-1)!.coordinates));
  const [networkOmission,setNetworkOmission]=useState("");
  const [networkHighlight,setNetworkHighlight]=useState(false);
  const networkRequest=useMemo(()=>({assets:visible,scope:networkScope,evidence:networkEvidence,origin:networkOrigin,destination:networkDestination,omission:networkOmission}),[visible,networkScope,networkEvidence,networkOrigin,networkDestination,networkOmission]);
  const {result:analysis,mode:analysisMode}=useNetworkAnalysis(networkRequest);
  const {graph,summary,origin,destination,omission,scenarioSummary,baselinePath,activePath}=analysis;
  const networkSegments=useMemo(()=>networkHighlight?pathSegments(activePath):[],[networkHighlight,activePath]);
  const preview=useMemo(()=>corridorPreview(draft),[draft]);
  const mapAssets=useMemo(()=>[...visible,...preview],[visible,preview]);
  const visibleIds=useMemo(()=>new Set(visible.map(asset=>asset.id)),[visible]);
  const selected=assets.find(asset=>asset.id===selectedId)??builtInAssets[4];
  const [zoom,setZoom]=useState(1);
  const [view,setView]=useState<"region"|"globe">("globe");
  const [globeUnavailable,setGlobeUnavailable]=useState(false);
  const [globeReady,setGlobeReady]=useState(false);
  const [resetKey,setResetKey]=useState(0);
  const [input,setInput]=useState<ScenarioInput>(initialInput);
  const [result,setResult]=useState<ScenarioInput>(initialInput);
  const [layersOpen,setLayersOpen]=useState(true);
  const [scenarioOpen,setScenarioOpen]=useState(true);
  const [assumptionsOpen,setAssumptionsOpen]=useState(true);
  const [helpOpen,setHelpOpen]=useState(false);
  const pending=input.capacity!==result.capacity||input.utilization!==result.utilization;
  const throughput=calculateThroughput(result);
  const matches=useMemo(()=>filterAssets(assets,search),[assets,search]);
  const pickAsset=(asset:Asset)=>{if(asset.id.startsWith("draft-"))return;setPicking(false);setSelectedId(asset.id);setCountryMode(false);setSearch("");};
  const addWaypoint=(point:Coordinates)=>setDraft(current=>current&&current.waypoints.length<corridorLimits.waypoints?{...current,waypoints:[...current.waypoints,waypointDraft(point)]}:current);
  const cancelDraft=()=>{setDraft(null);setEditingId(null);setPicking(false);};
  const selectCorridor=(id:string)=>{const asset=assets.find(item=>item.id===id);if(asset)pickAsset(asset);};
  const saveCorridor=(value:CorridorDraft)=>{
    if(!editingId&&corridors.length>=corridorLimits.corridors)throw new Error("The session corridor limit has been reached.");
    const c=validateCorridor(value,editingId??`scenario-corridor-${nextCorridor.current}`);
    if(!editingId)nextCorridor.current++;
    setCorridors(current=>editingId?current.map(item=>item.id===editingId?c:item):[...current,c]);
    pickAsset(corridorAsset(c));setStatusFilter("all");setCommodity("all");setEnergyLifecycle("all");setLayerSettings(current=>({...current,[c.category]:true}));cancelDraft();
  };
  const setMapPicking=(value:boolean)=>{setPicking(value);if(value){setCountryMode(false);document.getElementById("atlas-map")?.scrollIntoView({block:"start"});}};
  const pickEnergy=(asset:Asset)=>{pickAsset(asset);setLayerSettings(current=>({...current,energy:true}));};
  const pickTransport=(asset:Asset)=>{pickAsset(asset);setTransportEnabled(true);setLayerSettings(current=>({...current,[asset.category]:true}));};
  const importAssets=(items:Asset[])=>{setImported(items);setCountryMode(false);setSelectedId(items[0].id);setStatusFilter("all");setCommodity("all");setEnergyLifecycle("all");setLayerSettings(current=>({...current,...Object.fromEntries(items.map(asset=>[asset.category,true]))}));};
  function captureWorkspace():WorkspaceSnapshot{
    if(!analysisRef.current)throw new Error("Analysis not ready.");
    return {schemaVersion:1,corridors,imports:imported,schedules:Object.fromEntries(Object.entries(schedules).filter(([id])=>corridors.some(c=>c.id===id))),settings:{layers:layerSettings,status:statusFilter,commodity,energyLifecycle,transportEnabled,transportMode,transportLifecycle,temporalMode,year,view,selectedId,countryId,countryMode,overlay,networkScope,networkEvidence,networkOrigin,networkDestination,networkOmission,networkHighlight,model:result},analysis:analysisRef.current.snapshot()};
  }
  function restoreWorkspace(snapshot:WorkspaceSnapshot){
    const s=snapshot.settings;
    setCorridors(snapshot.corridors);setImported(snapshot.imports);setSchedules(restoredSchedules(snapshot));
    nextCorridor.current=Math.max(0,...snapshot.corridors.map(c=>Number(c.id.split("-").at(-1))))+1;
    setLayerSettings(s.layers);setStatusFilter(s.status);setCommodity(s.commodity);setEnergyLifecycle(s.energyLifecycle);setTransportEnabled(s.transportEnabled);setTransportMode(s.transportMode);setTransportLifecycle(s.transportLifecycle);
    setTemporalMode(s.temporalMode);setYear(s.year);setView(s.view);setSelectedId(s.selectedId);setCountryId(s.countryId);setCountryMode(s.countryMode);setOverlay(s.overlay);
    setNetworkScope(s.networkScope);setNetworkEvidence(s.networkEvidence);setNetworkOrigin(s.networkOrigin);setNetworkDestination(s.networkDestination);setNetworkOmission(s.networkOmission);setNetworkHighlight(s.networkHighlight);
    setInput(s.model);setResult(s.model);setSearch("");cancelDraft();setZoom(1);setResetKey(v=>v+1);setInitialAnalysis(snapshot.analysis);setRestoreKey(k=>k+1);
  }
  const clearAssets=()=>{setImported([]);if(selected.source.kind==="import")setSelectedId("baku");setStatusFilter("all");};
  return <div className="atlas-app">
    <a className="skip-link" href="#main-workspace">Skip to workspace</a>
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Globe2 size={27} strokeWidth={1.3}/></div><div><span className="wordmark">ATLAS</span><span className="brand-subtitle">Infrastructure intelligence</span></div></div>
      <div className="topbar-center"><span className="nav-current"><Map size={17}/> Explore</span><div className="scenario-name"><span>Scenario</span><strong>Trans-Caspian corridor</strong></div></div>
      <div className="topbar-end"><StatusBadge><FlaskConical size={14}/> Hypothetical scenario</StatusBadge><IconButton label="About this preview" onClick={()=>setHelpOpen(v=>!v)} aria-expanded={helpOpen}><CircleHelp size={19}/></IconButton></div>
    </header>
    {helpOpen&&<aside className="help-panel" aria-label="About this preview"><strong>ATLAS v1.0 · Scenario explorer</strong><p>The globe uses Natural Earth cartography on a shaded WebGL sphere. The regional map works without WebGL. Imported GeoJSON remains local and unverified unless explicitly hypothetical. Country indicators use a dated World Bank snapshot independent of the scenario year. Source-documented energy corridors have schematic geometry and dated capacity metadata; they are not live flows. The transportation explorer documents rail, ferry and port references; reported project status is not an operating route or a service schedule. Create hypothetical corridors with validated waypoints and optional assumptions. The economics workbench runs a deterministic hypothetical cash-flow model with explicit assumptions. Capture runs for comparison and one-at-a-time sensitivity. The timeline distinguishes dated catalog observations from fictional schedules; the economic and country models do not change with year. Graph analytics use matching schematic vertices and geometric distance, not actual navigation, capacity or service. With local server storage enabled, users can explicitly save and restore committed workspaces. Links and model inputs are not forecasts; terrain elevation and satellite imagery are not included.</p><button className="text-button" onClick={()=>setHelpOpen(false)}>Close information</button></aside>}
    <main id="main-workspace" className="workspace">
      <div className="workspace-title"><div><div className="eyebrow"><span className="live-dot"/> SCENARIO WORKSPACE</div><h1>Trans-Caspian corridor</h1><p>Explore the network. Model a different future.</p></div><span className="preview-label">ATLAS v1.0</span></div>
      <FlagshipDemo disabled={storageBusy} resetToken={guideReset} onLoad={snapshot=>{restoreWorkspace(snapshot);setDemoToken(token=>token+1);}}/>
      <WorkspaceLibrary capture={captureWorkspace} onRestore={snapshot=>{restoreWorkspace(snapshot);setGuideReset(token=>token+1);}} detachToken={demoToken} onBusyChange={setStorageBusy}/>
      <TemporalExplorer resetToken={restoreKey} mode={temporalMode} year={year} assets={assets} visible={visible} selected={selected} schedules={schedules} onMode={setMode} onYear={setYear} onSchedule={saveSchedule} onClearSchedule={clearSchedule} onSelect={pickAsset}/>
      <div className={`workspace-grid ${!layersOpen?"no-layers":""} ${!scenarioOpen?"no-scenario":""}`}>
        <aside className="panel layers-panel" aria-label="Map layers">
          <SectionHeading icon={<Layers size={18}/>} action={<IconButton label={layersOpen?"Collapse layers":"Expand layers"} onClick={()=>setLayersOpen(v=>!v)} aria-expanded={layersOpen}>{layersOpen?<ChevronLeft size={19}/>:<ChevronRight size={19}/>}</IconButton>}>Layers</SectionHeading>
          {layersOpen&&<div className="panel-content">
            <label className="search-field"><Search size={17}/><input aria-label="Search assets" placeholder="Search infrastructure assets" value={search} onChange={e=>setSearch(e.target.value)}/></label>
            {search.trim()&&<div className="search-results" aria-label="Matching assets">{matches.length?matches.map(h=><button key={h.id} onClick={()=>pickAsset(h)}><MapPin size={14}/><span>{h.name}<small>{h.country??categoryLabels[h.category]}</small></span></button>):<p>No matching assets.</p>}</div>}
            <div className="section-kicker">MAP SELECTION</div><div className="segmented country-mode" aria-label="Map selection"><button type="button" aria-pressed={!countryMode} onClick={()=>setCountryMode(false)}>Assets</button><button type="button" aria-pressed={countryMode} onClick={()=>{setCountryMode(true);setPicking(false);}}>Countries</button></div>
            <div className="section-kicker">NETWORK LAYERS</div>
            <div className="layer-list">{layers.map(layer=>{const Icon=layerIcons[layer.id];return <Toggle key={layer.id} label={layer.label} description={layer.description} icon={<Icon size={19} strokeWidth={1.7}/>} checked={layerSettings[layer.id]} onChange={value=>setLayerSettings(v=>({...v,[layer.id]:value}))}/>;})}</div>
            <div className="legend"><h3>Map legend</h3><div><span className="legend-line documented-line"/>Reported operational (schematic)</div><div><span className="legend-line documented-proposal"/>Reported project (schematic)</div><div><span className="legend-line proposed"/>Hypothetical connection</div><div><span className="legend-line unverified-line"/>Unverified imported asset</div><div><span className="legend-line border-line"/>Country boundary</div><div><span className="legend-dot"/>Reference hub</div></div>
            <div className="layer-foot"><Earth size={16}/><span>Natural Earth · 1:50m / 110m<br/><small>Generalized boundaries</small></span></div>
          </div>}
        </aside>
        <section id="atlas-map" className={`map-panel panel ${view==="globe"&&!globeUnavailable?"globe-panel":""}`} aria-label="Interactive map preview">
          <div className="map-top"><div className="map-caption"><span className="live-dot"/><span>{view==="region"?"Regional projection":globeUnavailable?"2D globe fallback":globeReady?"3D globe · WebGL":"Loading globe"}</span></div><div className="segmented" aria-label="Map projection"><button type="button" aria-pressed={view==="region"} onClick={()=>{setView("region");setZoom(1);setGlobeReady(false);}}>Region</button><button type="button" aria-pressed={view==="globe"} onClick={()=>{if(view!=="globe"||globeUnavailable){setView("globe");setZoom(1);setGlobeUnavailable(false);setGlobeReady(false);}}}>Globe</button></div></div>
          {view==="globe"&&!globeUnavailable
            ? <GlobeErrorBoundary onUnavailable={()=>{setGlobeUnavailable(true);setGlobeReady(false);}}><GlobeViewport networkSegments={networkSegments} picking={picking} onWaypoint={addWaypoint} assets={mapAssets} boundaries={layerSettings.boundaries} zoom={zoom} selected={selected.id} resetKey={resetKey} countryId={countryMode?countryId:null} overlay={overlay} onCountry={pickCountry} onSelect={pickAsset} onZoom={setZoom} onReady={()=>setGlobeReady(true)} onUnavailable={()=>{setGlobeUnavailable(true);setGlobeReady(false);}}/></GlobeErrorBoundary>
            : <MapPreview networkSegments={networkSegments} picking={picking} onWaypoint={addWaypoint} assets={mapAssets} boundaries={layerSettings.boundaries} view={view} zoom={zoom} selected={selected} resetKey={resetKey} countryId={countryMode?countryId:null} overlay={overlay} onCountry={pickCountry} onSelect={pickAsset}/>}
          {view==="globe"&&globeUnavailable&&<div className="globe-fallback" role="status">WebGL unavailable. Showing the 2D globe. <button type="button" onClick={()=>{setGlobeUnavailable(false);setGlobeReady(false);}}>Retry 3D</button></div>}
          {view==="globe"&&globeReady&&!globeUnavailable&&<div className="globe-hint">Drag to rotate · Scroll or pinch to zoom</div>}
          {picking&&<div className="map-picking-banner" role="status"><span><Crosshair size={16}/> {draft&&draft.waypoints.length>=corridorLimits.waypoints?"Waypoint limit reached":`Click or tap the map to add a waypoint · ${draft?.waypoints.length??0}/32`}</span><button type="button" className="secondary-button" onClick={()=>{setPicking(false);document.getElementById("corridor-builder")?.scrollIntoView({block:"start"});}}>Finish map picking</button></div>}
          <div className="map-controls"><div className="compass" aria-hidden="true"><Compass size={24} strokeWidth={1.4}/><span>N</span></div><div className="control-stack"><IconButton label="Zoom in" disabled={zoom>=ZOOM_LIMITS.max-.001} onClick={()=>setZoom(v=>clampZoom(v+.2))}><Plus size={20}/></IconButton><IconButton label="Zoom out" disabled={zoom<=ZOOM_LIMITS.min+.001} onClick={()=>setZoom(v=>clampZoom(v-.2))}><Minus size={20}/></IconButton></div><IconButton label="Reset map view" onClick={()=>{setZoom(1);setResetKey(v=>v+1);}}><Crosshair size={19}/></IconButton></div>
          {networkSegments.length>0&&<div className="network-map-key"><span className="network-map-line"/> Schematic path · {networkSegments.length} segments</div>}
          <div className="map-bottom"><div className="map-inspector"><MapPin size={18}/><div><strong>{countryMode?countryName(countryId):selected.name}</strong><span>{countryMode?(countryProvider.get(countryId)?"Country · WDI snapshot":"Country · No snapshot data"):`${selected.country??categoryLabels[selected.category]} · ${evidenceLabels[selected.status]}`}{!countryMode&&temporalMode!=="catalog"&&<span>{stageLabels[temporalState(selected,temporalMode,year,schedules).stage]}{!temporalState(selected,temporalMode,year,schedules).eligible?" · Time filtered":""}</span>}</span></div></div><span className="map-scale">{visible.length} assets visible{preview.length>0&&<><br/>+ {preview.length} draft features</>}<br/><small>{overlay==="none"?"Dated data · schematic networks":`${countrySources[overlay].label} · ${countrySources[overlay].year}`}</small></span></div>
        </section>
        <aside className="panel scenario-panel" aria-label="Scenario builder">
          <SectionHeading icon={<Settings2 size={18}/>} action={<IconButton label={scenarioOpen?"Collapse scenario":"Expand scenario"} onClick={()=>setScenarioOpen(v=>!v)} aria-expanded={scenarioOpen}>{scenarioOpen?<ChevronRight size={19}/>:<ChevronLeft size={19}/>}</IconButton>}>Scenario builder</SectionHeading>
          {scenarioOpen&&<div className="panel-content scenario-content">
            <div className="section-kicker">REFERENCE HUBS</div><div className="hub-list">{["istanbul","kars","baku","turkmenbasy","tashkent"].map(id=>{const hub=builtInAssets.find(h=>h.id===id)!;return <button key={id} className={`hub-row ${selected.id===id?"selected":""}`} aria-pressed={selected.id===id} onClick={()=>pickAsset(hub)}><span className="route-point"/><span>{hub.name}<small>{hub.country}</small></span>{selected.id===id&&<ArrowUpRight size={15}/>}</button>;})}</div>
            <div className="scenario-inputs"><RangeField label="Annual capacity" value={input.capacity} min={scenarioBounds.capacity.min} max={scenarioBounds.capacity.max} step={1} suffix="Mt/yr" onChange={capacity=>setInput(v=>({...v,capacity}))}/><RangeField label="Utilization" value={input.utilization} min={scenarioBounds.utilization.min} max={scenarioBounds.utilization.max} step={5} suffix="%" onChange={utilization=>setInput(v=>({...v,utilization}))}/></div>
            <button type="button" className="primary-button" onClick={()=>setResult({...input})}><ChartNoAxesColumnIncreasing size={18}/> Update model preview</button>
            <span className="model-status" role="status">{pending?"Inputs changed · update to apply":"Preview calculated from current inputs"}</span>
            <div className="assumptions"><button type="button" aria-expanded={assumptionsOpen} onClick={()=>setAssumptionsOpen(v=>!v)}><span>Model assumptions</span><ChevronDown size={16} className={assumptionsOpen?"open":""}/></button>{assumptionsOpen&&<p>Throughput = capacity × utilization. This basic preview is independent of the economic simulation below. No route or trade forecast.</p>}</div>
          </div>}
        </aside>
      </div>
      <NetworkAnalytics analysisMode={analysisMode} graph={graph} summary={summary} scenario={scenarioSummary} scope={networkScope} evidence={networkEvidence} origin={origin} destination={destination} omission={omission} baseline={baselinePath} path={activePath} highlight={networkHighlight} onScope={setNetworkScope} onEvidence={setNetworkEvidence} onOrigin={setNetworkOrigin} onDestination={setNetworkDestination} onOmission={setNetworkOmission} onHighlight={value=>{setNetworkHighlight(value);if(value)document.getElementById("atlas-map")?.scrollIntoView({block:"start"});}}/>
      <CorridorBuilder corridors={corridors} draft={draft} editingId={editingId} picking={picking} visibleIds={visibleIds} onDraft={setDraft} onNew={()=>{setEditingId(null);setDraft(emptyCorridor());}} onEdit={id=>{const c=corridors.find(item=>item.id===id);if(c){setEditingId(id);setDraft(toDraft(c));}}} onCancel={cancelDraft} onSave={saveCorridor} onRemove={id=>{setCorridors(current=>current.filter(item=>item.id!==id));clearSchedule(id);if(selectedId===id)setSelectedId("baku");}} onSelect={selectCorridor} onPicking={setMapPicking}/>
      <SimulationWorkbench key={restoreKey} ref={analysisRef} initial={initialAnalysis} corridors={corridors}/>
      <TransportNetwork assets={assets} visible={visible} selected={selected} mode={transportMode} lifecycle={transportLifecycle} enabled={transportEnabled} onMode={setTransportMode} onLifecycle={setTransportLifecycle} onEnable={setTransportEnabled} onSelect={pickTransport}/>
      <EnergyNetwork assets={assets} visible={visible} selected={selected} commodity={commodity} lifecycle={energyLifecycle} enabled={layerSettings.energy} onCommodity={setCommodity} onLifecycle={setEnergyLifecycle} onEnable={value=>setLayerSettings(current=>({...current,energy:value}))} onSelect={pickEnergy}/>
      <CountryIntelligence selected={countryId} onSelect={pickCountry} overlay={overlay} onOverlay={setOverlay}/>
      <AssetCatalog assets={assets} visible={visible} selected={selected} filter={statusFilter} onFilter={setStatusFilter} onSelect={pickAsset} onImport={importAssets} onClear={clearAssets}/>
      <section className="panel outcomes" aria-label="Illustrative model outcomes"><div className="outcome-heading"><div><span className="section-kicker">MODEL PREVIEW · {year}</span><h2>Selected outcomes</h2></div><StatusBadge>Illustrative inputs</StatusBadge></div><div className="outcome-grid"><div className="metric"><span>Annual capacity</span><strong>{result.capacity.toFixed(1)} <small>Mt/yr</small></strong><div className="metric-track"><span style={{width:`${result.capacity/40*100}%`}}/></div></div><div className="metric"><span>Annual throughput</span><strong className="metric-accent">{throughput.toFixed(1)} <small>Mt/yr</small></strong><div className="metric-track"><span className="mint" style={{width:`${throughput/40*100}%`}}/></div></div><div className="metric"><span>Unused capacity</span><strong>{(result.capacity-throughput).toFixed(1)} <small>Mt/yr</small></strong><div className="metric-caption"><ArrowDownRight size={15}/> {100-result.utilization}% unutilized</div></div></div></section>
    </main>
    <footer className="footer"><span>ATLAS · v1.0 · Infrastructure scenario explorer</span><span>Geographic preview: Natural Earth · Imported assertions unverified</span></footer>
  </div>;
}
