"use client";
import { TrainFront, Ship, Anchor } from "lucide-react";
import { matchesTransport,transportCapacityLabel,transportModeLabels,transportLifecycleLabels,type TransportModeFilter,type TransportLifecycleFilter } from "@/src/domain/transport";
import type { Asset } from "@/src/domain/assets";
import { SectionHeading } from "./ui";
type Props={assets:readonly Asset[];visible:readonly Asset[];selected:Asset;mode:TransportModeFilter;lifecycle:TransportLifecycleFilter;enabled:boolean;onMode:(value:TransportModeFilter)=>void;onLifecycle:(value:TransportLifecycleFilter)=>void;onEnable:(value:boolean)=>void;onSelect:(asset:Asset)=>void};
const modeIcons={rail:TrainFront,ferry:Ship,port:Anchor};
export function TransportNetwork({assets,visible,selected,mode,lifecycle,enabled,onMode,onLifecycle,onEnable,onSelect}:Props){
  const transport=assets.filter(asset=>asset.transport);
  const matching=transport.filter(asset=>matchesTransport(asset,true,mode,lifecycle));
  const visibleIds=new Set(visible.map(asset=>asset.id));
  const facts=selected.transport;
  return <section id="transport-network" className="panel energy-panel" aria-label="Transportation network">
    <SectionHeading icon={<TrainFront size={18}/>} action={<span className="catalog-count" aria-live="polite">{matching.filter(asset=>visibleIds.has(asset.id)).length} of {transport.length} on map</span>}>Transportation networks</SectionHeading>
    <div className="energy-toolbar">
      <button type="button" className="secondary-button" aria-pressed={enabled} onClick={()=>onEnable(!enabled)}>{enabled?"Hide documented transport":"Show documented transport"}</button>
      <label className="select-field">Transport mode<select value={mode} onChange={e=>onMode(e.target.value as TransportModeFilter)}><option value="all">All modes</option>{Object.entries(transportModeLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label className="select-field">Transport lifecycle<select value={lifecycle} onChange={e=>onLifecycle(e.target.value as TransportLifecycleFilter)}><option value="all">All lifecycles</option>{Object.entries(transportLifecycleLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <p className="asset-notice">Dated evidence, schematic geometry. No timetables, routing, live capacity or freight forecasts.</p>
    </div>
    <div className="energy-grid">
      <div className="energy-list" aria-label="Transportation features">{matching.length?matching.map(asset=>{const facts=asset.transport!;const Icon=modeIcons[facts.mode];return <button type="button" key={asset.id} className={`catalog-row ${selected.id===asset.id?"selected":""}`} aria-pressed={selected.id===asset.id} onClick={()=>onSelect(asset)}><Icon size={17}/><span className="catalog-name">{asset.name}<small>{transportModeLabels[facts.mode]} · {transportLifecycleLabels[facts.reportedLifecycle]}</small></span>{!visibleIds.has(asset.id)&&<span className="hidden-label">Hidden</span>}</button>;}):<p className="asset-notice">No matching transportation features.</p>}</div>
      <div className="energy-detail" aria-label="Selected transportation details">{facts?<><div className="detail-title"><h3>{selected.name}</h3></div>{!visibleIds.has(selected.id)&&<p className="asset-notice">Hidden on map by current filters or layer settings.</p>}
        <div className="energy-facts"><div><span>Mode</span><strong>{transportModeLabels[facts.mode]}</strong></div><div><span>Reported lifecycle</span><strong>{transportLifecycleLabels[facts.reportedLifecycle]}</strong><small>As of {facts.statusDate}</small></div><div><span>Published capacity</span><strong>{transportCapacityLabel(facts.capacity)}</strong>{facts.capacity&&<small>{facts.capacity.basis} · {facts.capacity.sourceDate}</small>}</div><div><span>Principal corridor</span><strong>{facts.corridor}</strong><small>Regional schematic only</small></div></div>
        <div className="energy-sources"><a href={selected.source.url!} target="_blank" rel="noreferrer">Status source: {selected.source.label}</a><span>Retrieved {facts.retrievedAt} · Not live telemetry</span></div><p className="asset-notice">{facts.note}</p></>:<p className="asset-notice">Select a rail corridor, ferry connection or regional port to inspect its evidence.</p>}</div>
    </div>
  </section>;
}
