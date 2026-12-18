"use client";
import { Flame,Route,MapPin } from "lucide-react";
import { capacityLabel,commodityLabels,energyStatus,energyStatusLabels,matchesEnergy,type CommodityFilter,type EnergyStatusFilter } from "@/src/domain/energy";
import type { Asset } from "@/src/domain/assets";
import { SectionHeading } from "./ui";
type Props={assets:readonly Asset[];visible:readonly Asset[];selected:Asset;commodity:CommodityFilter;lifecycle:EnergyStatusFilter;enabled:boolean;onCommodity:(value:CommodityFilter)=>void;onLifecycle:(value:EnergyStatusFilter)=>void;onEnable:(value:boolean)=>void;onSelect:(asset:Asset)=>void};
export function EnergyFactsPanel({asset}:{asset:Asset}){
  const facts=asset.energy;
  if(!facts)return <p className="asset-notice">No curated energy metadata. Imported and hypothetical features do not establish an operating asset or published capacity.</p>;
  return <>
    <div className="energy-facts">
      <div><span>Commodity</span><strong>{commodityLabels[facts.commodity]}</strong></div>
      <div><span>Reported lifecycle</span><strong>{energyStatusLabels[energyStatus(asset)]}</strong><small>As of {facts.statusDate}</small></div>
      <div><span>Published capacity</span><strong>{capacityLabel(facts.capacity)}</strong>{facts.capacity&&<small>{facts.capacity.basis} · {facts.capacity.sourceDate}</small>}</div>
      <div><span>Principal corridor</span><strong>{facts.direction}</strong><small>{facts.kind==="export hub"?"Regional export hub":"Pipeline corridor"} · schematic only</small></div>
    </div>
    <div className="energy-sources"><a href={asset.source.url!} target="_blank" rel="noreferrer">Status source: {asset.source.label}</a>{facts.capacity&&<a href={facts.capacity.sourceUrl} target="_blank" rel="noreferrer">Capacity source: {facts.capacity.sourceLabel}</a>}<span>Retrieved {facts.retrievedAt} · Not live telemetry</span></div>
    <p className="asset-notice">{facts.note}</p>
  </>;
}
export function EnergyNetwork({assets,visible,selected,commodity,lifecycle,enabled,onCommodity,onLifecycle,onEnable,onSelect}:Props){
  const energy=assets.filter(asset=>asset.category==="energy");
  const matching=energy.filter(asset=>matchesEnergy(asset,commodity,lifecycle));
  const visibleIds=new Set(visible.map(asset=>asset.id));
  const shown=matching.filter(asset=>visibleIds.has(asset.id)).length;
  return <section id="energy-network" className="panel energy-panel" aria-label="Energy network">
    <SectionHeading icon={<Flame size={18}/>} action={<span className="catalog-count" aria-live="polite">{shown} of {energy.length} on map</span>}>Energy networks</SectionHeading>
    <div className="energy-toolbar">
      <button type="button" className="secondary-button" aria-pressed={enabled} onClick={()=>onEnable(!enabled)}>{enabled?"Hide energy layer":"Show energy layer"}</button>
      <label className="select-field">Energy commodity<select value={commodity} onChange={e=>onCommodity(e.target.value as CommodityFilter)}><option value="all">All commodities</option><option value="gas">Natural gas</option><option value="oil">Crude oil</option><option value="mixed">Oil and gas</option><option value="unspecified">Unspecified</option></select></label>
      <label className="select-field">Energy lifecycle<select value={lifecycle} onChange={e=>onLifecycle(e.target.value as EnergyStatusFilter)}><option value="all">All lifecycles</option>{Object.entries(energyStatusLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <p className="asset-notice">Schematic routes only. Capacity values retain published units, dates and definitions; no flow aggregation.</p>
    </div>
    <div className="energy-grid">
      <div className="energy-list" aria-label="Energy features">{matching.length?matching.map(asset=><button key={asset.id} type="button" className={`catalog-row ${selected.id===asset.id?"selected":""}`} aria-pressed={selected.id===asset.id} onClick={()=>onSelect(asset)}>
        {asset.geometry.type==="Point"?<MapPin size={17}/>:<Route size={17}/>}<span className="catalog-name">{asset.name}<small>{asset.energy?commodityLabels[asset.energy.commodity]:"Unspecified commodity"} · {energyStatusLabels[energyStatus(asset)]}</small></span>{!visibleIds.has(asset.id)&&<span className="hidden-label">Hidden</span>}
      </button>):<p className="asset-notice">No matching energy features.</p>}</div>
      <div className="energy-detail" aria-label="Selected energy details">{selected.category==="energy"?<><div className="detail-title"><h3>{selected.name}</h3></div>{!visibleIds.has(selected.id)&&<p className="asset-notice">Hidden on map by current filters or layer settings.</p>}<EnergyFactsPanel asset={selected}/></>:<p className="asset-notice">Select an energy corridor or hub to inspect its source, lifecycle and capacity.</p>}</div>
    </div>
  </section>
}
