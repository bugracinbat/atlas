"use client";
import { useMemo,useRef,useState } from "react";
import { Database, Download, MapPin, Route, Search, Trash2, Upload } from "lucide-react";
import { assetAnchor, assetLengthKm, categoryLabels, evidenceLabels, filterAssets, IMPORT_LIMITS, parseGeoJson, type Asset, type StatusFilter } from "@/src/domain/assets";
import { transportCapacityLabel,transportLifecycleLabels } from "@/src/domain/transport";
import { capacityLabel,energyStatus,energyStatusLabels } from "@/src/domain/energy";
import { SectionHeading } from "./ui";

type Props={assets:readonly Asset[];visible:readonly Asset[];selected:Asset|null;filter:StatusFilter;onFilter:(status:StatusFilter)=>void;onSelect:(asset:Asset)=>void;onImport:(assets:Asset[])=>void;onClear:()=>void};
export function AssetCatalog({assets,visible,selected,filter,onFilter,onSelect,onImport,onClear}:Props){
  const [query,setQuery]=useState(""),[message,setMessage]=useState(""),[error,setError]=useState(""),[loading,setLoading]=useState(false);
  const revision=useRef(0);
  const imported=assets.filter(asset=>asset.source.kind==="import").length;
  const matches=useMemo(()=>filterAssets(assets,query),[assets,query]);
  const visibleIds=useMemo(()=>new Set(visible.map(asset=>asset.id)),[visible]);
  const length=useMemo(()=>selected?assetLengthKm(selected):null,[selected]);
  const anchor=useMemo(()=>selected?assetAnchor(selected):null,[selected]);
  async function importFile(file:File|undefined){
    if(!file)return;const current=++revision.current;setError("");setMessage("");setLoading(true);
    try{
      if(file.size>IMPORT_LIMITS.bytes)throw new Error("File exceeds the 256 KiB import limit.");
      const parsed=parseGeoJson(await file.text());if(current!==revision.current)return;
      onImport(parsed);setMessage(`Imported ${parsed.length} feature${parsed.length===1?"":"s"} from ${file.name}. Local until workspace saved.`);
    }catch(problem){if(current===revision.current)setError(problem instanceof Error?problem.message:"Unable to import file.");}
    finally{if(current===revision.current)setLoading(false);}
  }
  return <section className="panel catalog-panel" aria-label="Infrastructure asset catalog">
    <SectionHeading icon={<Database size={18}/>} action={<span className="catalog-count" aria-live="polite">{visible.length} of {assets.length} assets visible</span>}>Infrastructure catalog</SectionHeading>
    <div className="catalog-import">
      <div className="import-description"><strong><Upload size={14}/> Import a GeoJSON dataset</strong><span>Point and LineString features · 256 KiB / 100 features · local until workspace saved</span></div>
      <div className="import-actions">
        <label className="file-upload"><span className="visually-hidden">Import GeoJSON file</span><input aria-label="Import GeoJSON file" type="file" accept=".geojson,.json,application/geo+json,application/json" disabled={loading} onChange={event=>{void importFile(event.currentTarget.files?.[0]);event.currentTarget.value="";}}/></label>
        <a href={`${process.env.NEXT_PUBLIC_ATLAS_BASE_PATH||""}/example-infrastructure.geojson`} download className="secondary-button"><Download size={15}/> Sample</a>
        {imported>0&&<button className="secondary-button" disabled={loading} onClick={()=>{revision.current++;onClear();setError("");setMessage("Imported dataset cleared.");}}><Trash2 size={14}/> Clear import ({imported})</button>}
      </div>
      {loading&&<p role="status" className="import-message">Validating dataset…</p>}
      {message&&<p role="status" className="import-message">{message}</p>}
      {error&&<p role="alert" className="import-error">{error}</p>}
    </div>
    <div className="catalog-grid">
      <div className="catalog-list-column">
        <div className="catalog-filters">
          <label className="search-field"><Search size={16}/><input aria-label="Filter catalog" placeholder="Search all features" value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <label className="select-field"><span>Map status</span><select value={filter} onChange={event=>onFilter(event.target.value as StatusFilter)}><option value="all">All statuses</option><option value="reference">Reference points</option><option value="sourced">Documented</option><option value="hypothetical">Hypothetical</option><option value="unverified">Unverified</option></select></label>
        </div>
        <div className="catalog-list" aria-label="Catalog features">
          {matches.length?matches.map(asset=><button type="button" key={asset.id} className={`catalog-row ${selected?.id===asset.id?"selected":""}`} aria-pressed={selected?.id===asset.id} onClick={()=>onSelect(asset)}>
            {asset.geometry.type==="Point"?<MapPin size={17}/>:<Route size={17}/>}<span className="catalog-name">{asset.name}<small>{categoryLabels[asset.category]}{asset.country?` · ${asset.country}`:""}</small></span>
            <span className={`evidence-chip ${asset.status}`}>{evidenceLabels[asset.status]}</span>{!visibleIds.has(asset.id)&&<span className="hidden-label">Hidden</span>}
          </button>):<p className="catalog-empty">No matching features.</p>}
        </div>
      </div>
      <div className="asset-detail" aria-label="Selected asset details">
        <span className="section-kicker">FEATURE INSPECTOR</span>
        {selected?<><div className="detail-title"><h3>{selected.name}</h3><span className={`evidence-chip ${selected.status}`}>{evidenceLabels[selected.status]}</span></div>
        {!visibleIds.has(selected.id)&&<p className="asset-notice">Hidden on map by current layer or status filters.</p>}
        <dl><div><dt>Category</dt><dd>{categoryLabels[selected.category]}</dd></div><div><dt>Geometry</dt><dd>{selected.geometry.type}</dd></div>
          {selected.declaredStatus&&<div><dt>Declared lifecycle</dt><dd>{selected.declaredStatus}</dd></div>}
          {!selected.energy&&!selected.transport&&<div><dt>{selected.geometry.type==="Point"?"Coordinates":"Midpoint"}</dt><dd className="mono-value">{anchor!.map(value=>value.toFixed(4)).join(", ")}</dd></div>}
          {length!==null&&!selected.energy&&!selected.transport&&<div><dt>Approx. surface length</dt><dd className="mono-value">{length.toLocaleString("en-US",{maximumFractionDigits:1})} km</dd></div>}
          <div><dt>Source</dt><dd>{selected.source.label}</dd></div>
          {selected.source.url&&selected.source.kind!=="curated"&&<div><dt>Declared source URL</dt><dd className="source-url">{selected.source.url}</dd></div>}
        </dl>{selected.energy&&<div className="energy-summary"><p>{energyStatusLabels[energyStatus(selected)]} · {capacityLabel(selected.energy.capacity)}</p><a className="secondary-button" href="#energy-network">View energy source and capacity details</a></div>} {selected.transport&&<div className="energy-summary"><p>{transportLifecycleLabels[selected.transport.reportedLifecycle]} · {transportCapacityLabel(selected.transport.capacity)}</p><a className="secondary-button" href="#transport-network">View transportation source details</a></div>} {selected.geometry.type==="LineString"&&!selected.energy&&!selected.transport&&<p className="asset-notice">Spherical length of supplied vertices, not surveyed infrastructure length or travel distance.</p>}
          {selected.source.kind==="scenario"&&<a className="secondary-button" href="#corridor-builder">Manage hypothetical corridor</a>}{selected.status==="unverified"&&<p className="asset-notice unverified-note">Imported lifecycle and source are user assertions, not independently verified.</p>}
        </>:<p className="catalog-empty">Choose a feature to inspect its source and geometry.</p>}
      </div>
    </div>
  </section>;
}
