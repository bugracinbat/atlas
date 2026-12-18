"use client";
import {useEffect,useState} from "react";
import {CalendarClock, ChevronLeft, ChevronRight, Pause, Play} from "lucide-react";
import type {Asset} from "@/src/domain/assets";
import {clampYear, nextYear, stageLabels, temporalState, validateSchedule, yearBounds, type Schedule, type Schedules, type TemporalMode} from "@/src/domain/temporal";
import {IconButton,SectionHeading} from "./ui";

const modeLabels:Record<TemporalMode,string>={catalog:"All assets",evidence:"Dated evidence",scenario:"Hypothetical future"};
const descriptions:Record<TemporalMode,string>={
  catalog:"Unfiltered catalog. Year labels the model preview only.",
  evidence:"Show only curated observations dated through the selected year, plus geographic references. Not a historical inventory.",
  scenario:"Freeze documented observations at the 2026 snapshot and reveal fictional schedules by year. No future facts are inferred.",
};
function ScheduleEditor({asset,schedule,onSave,onClear,resetToken}:{resetToken:number;asset:Asset;schedule:Schedule|undefined;onSave:(id:string,schedule:Schedule)=>void;onClear:(id:string)=>void}){
  const [draft,setDraft]=useState({planned:String(schedule?.planned??2027),construction:String(schedule?.construction??2030),operation:String(schedule?.operation??2035)});
  const [error,setError]=useState("");
  const [lastReset,setLastReset]=useState(resetToken);
  if(lastReset!==resetToken){setLastReset(resetToken);setDraft({planned:String(schedule?.planned??2027),construction:String(schedule?.construction??2030),operation:String(schedule?.operation??2035)});setError("");}
  return <form className="temporal-editor" onSubmit={event=>{event.preventDefault();try{const parsed=validateSchedule({planned:Number(draft.planned),construction:Number(draft.construction),operation:Number(draft.operation)});onSave(asset.id,parsed);setError("");}catch(e){setError(e instanceof Error?e.message:"Invalid schedule.");}}}>
    <p>Assign fictional milestones to {asset.name}. Dates change only the scenario map, not economic results.</p>
    <div className="temporal-fields">{(["planned","construction","operation"] as const).map(field=><label key={field}>{field==="planned"?"Planning year":field==="construction"?"Construction year":"Operation year"}<input type="number" min="2026" max="2040" step="1" required value={draft[field]} onChange={e=>setDraft(current=>({...current,[field]:e.target.value}))}/></label>)}</div>
    <div className="temporal-actions"><button className="secondary-button" type="submit">Save hypothetical schedule</button>{schedule&&<button type="button" className="secondary-button" onClick={()=>{onClear(asset.id);setError("");}}>Remove schedule</button>}</div>
    {error&&<p role="alert" className="model-error">{error}</p>}
  </form>;
}
export function TemporalExplorer({mode,year,assets,visible,selected,schedules,onMode,onYear,onSchedule,onClearSchedule,onSelect,resetToken=0}:{resetToken?:number;mode:TemporalMode;year:number;assets:readonly Asset[];visible:readonly Asset[];selected:Asset;schedules:Schedules;onMode:(mode:TemporalMode)=>void;onYear:(year:number)=>void;onSchedule:(id:string,schedule:Schedule)=>void;onClearSchedule:(id:string)=>void;onSelect:(asset:Asset)=>void}){
  const [playing,setPlaying]=useState(false);
  const [scheduleId,setScheduleId]=useState("");
  const [lastReset,setLastReset]=useState(resetToken);
  if(lastReset!==resetToken){setLastReset(resetToken);setPlaying(false);setScheduleId("");}
  const {min,max}=yearBounds(mode);
  const eligible=assets.filter(asset=>temporalState(asset,mode,year,schedules).eligible);
  const selectedState=temporalState(selected,mode,year,schedules);
  const authorable=assets.filter(asset=>asset.status==="hypothetical"&&asset.source.kind==="scenario");
  const editorAsset=authorable.find(asset=>asset.id===scheduleId)??authorable[0];
  const records=assets.filter(asset=>asset.status!=="reference").map(asset=>({asset,state:temporalState(asset,mode,year,schedules)}));
  const active=playing&&mode!=="catalog"&&year<max;
  useEffect(()=>{
    if(!active)return;
    const timer=window.setTimeout(()=>onYear(nextYear(year,mode)),1000);
    return ()=>window.clearTimeout(timer);
  },[active,mode,year,onYear]);
  function changeMode(value:TemporalMode){setPlaying(false);onMode(value);}
  function changeYear(value:number){setPlaying(false);onYear(clampYear(value,mode));}
  return <section className="panel temporal-panel" id="temporal-intelligence" aria-label="Temporal intelligence">
    <SectionHeading icon={<CalendarClock size={18}/>} action={<span className="catalog-count">{visible.length} on map · {eligible.length} eligible</span>}>Temporal intelligence</SectionHeading>
    <div className="temporal-content">
      <div className="temporal-top"><div className="segmented temporal-modes" aria-label="Timeline mode">{(Object.keys(modeLabels) as TemporalMode[]).map(value=><button key={value} type="button" aria-pressed={mode===value} onClick={()=>changeMode(value)}>{modeLabels[value]}</button>)}</div><span className="temporal-mode-note">{descriptions[mode]}</span></div>
      <div className="temporal-axis">
        <div className="timeline-heading"><span>Scenario year</span><strong>{year}</strong></div>
        <div className="temporal-play"><IconButton label="Previous year" disabled={year<=min} onClick={()=>changeYear(year-1)}><ChevronLeft size={17}/></IconButton><IconButton label={active?"Pause timeline":"Play timeline"} disabled={mode==="catalog"} onClick={()=>{if(active)setPlaying(false);else{if(year>=max)onYear(min);setPlaying(true);}}}>{active?<Pause size={17}/>:<Play size={17}/>}</IconButton><IconButton label="Next year" disabled={year>=max} onClick={()=>changeYear(year+1)}><ChevronRight size={17}/></IconButton></div>
        <div className="timeline-slider"><input aria-label="Scenario year" type="range" min={min} max={max} value={year} onChange={e=>changeYear(Number(e.target.value))}/><div><span>{min}</span><span>{Math.round((min+max)/2)}</span><span>{max}</span></div></div>
        <button type="button" className="secondary-button" onClick={()=>changeYear(clampYear(2026,mode))}>2026 snapshot</button>
      </div>
      {mode!=="catalog"&&<div className="temporal-summary"><span><strong>{eligible.filter(a=>a.status==="sourced").length}</strong> dated observations</span><span><strong>{eligible.filter(a=>a.status==="hypothetical").length}</strong> hypothetical schedules</span><span><strong>{eligible.filter(a=>a.status==="reference").length}</strong> reference points</span><span><strong>{assets.length-eligible.length}</strong> excluded by time</span></div>}
      <details className="temporal-details"><summary>Timeline records and hypothetical schedules</summary>
        <p className="temporal-selected"><strong>{selected.name}</strong> · {stageLabels[selectedState.stage]}{selectedState.year!==null?" · "+selectedState.year:""}. {selectedState.description}</p>
        <div className="temporal-records" tabIndex={0} role="region" aria-label="Scrollable temporal records"><table><caption>Lifecycle records · {year}</caption><thead><tr><th scope="col">Asset</th><th scope="col">Observation / assumed stage</th><th scope="col">Year</th><th scope="col">Map</th></tr></thead><tbody>{records.map(({asset,state})=><tr key={asset.id}><th scope="row"><button type="button" className="text-button" onClick={()=>onSelect(asset)}>{asset.name}</button></th><td className={state.stage.startsWith("hypothetical")?"temporal-fiction":""}>{stageLabels[state.stage]}</td><td>{state.year??"—"}</td><td>{visible.some(item=>item.id===asset.id)?"Visible":state.eligible?"Layer hidden":"Time filtered"}</td></tr>)}</tbody></table></div>
        {editorAsset&&<div className="temporal-config"><label>Saved corridor<select value={editorAsset.id} onChange={e=>setScheduleId(e.target.value)}>{authorable.map(asset=><option key={asset.id} value={asset.id}>{asset.name}</option>)}</select></label><ScheduleEditor key={editorAsset.id} resetToken={resetToken} asset={editorAsset} schedule={schedules[editorAsset.id]} onSave={onSchedule} onClear={onClearSchedule}/></div>}
      </details>
    </div>
  </section>;
}
