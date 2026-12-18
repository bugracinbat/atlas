"use client";
import {useImperativeHandle,useMemo,useRef,useState,type Ref} from "react";
import { ChartNoAxesColumnIncreasing,Download,GitCompareArrows,Plus,Trash2 } from "lucide-react";
import {captureScenario,compareScenarios,compatibilityReason,exportComparison,MAX_ALTERNATIVES,presetScenario,SENSITIVITY_PERCENTS,type ComparisonResult,type ScenarioSnapshot,type SensitivityPercent} from "@/src/domain/comparison";
import {runSimulation,type SimulationResult} from "@/src/domain/simulation";
import type {SavedAnalysis} from "@/src/domain/workspace";
import {SectionHeading} from "./ui";

const number=(n:number,max=2)=>new Intl.NumberFormat("en-US",{maximumFractionDigits:max}).format(n===0?0:n);
const money=(n:number)=>`${n<0?"−":""}$${number(Math.abs(n))}M`;
const signed=(n:number)=>`${n>0?"+":n<0?"−":""}$${number(Math.abs(n))}M`;
const colors=["#67e8f9","#5ee0ad","#fbbf24","#c4a5fd"];
const dashes=["0","7 4","4 4","10 3 2 3"];
function ComparisonChart({comparison}:{comparison:ComparisonResult}){
  const scenarios=[comparison.baseline,...comparison.alternatives.map(a=>a.scenario)],horizon=comparison.baseline.result.inputs.horizonYears;
  const scale=Math.max(1,...scenarios.flatMap(s=>s.result.cashFlows.map(row=>Math.abs(row.cumulativeCashFlow))));
  return <figure className="compare-chart" aria-label="Comparative cumulative cash flow">
    <figcaption><span>Undiscounted cumulative cash flow</span><small>USD million · common operating horizon</small></figcaption>
    <svg viewBox="0 0 656 235" role="img" aria-label={scenarios.map(s=>s.name+" ends at "+money(s.result.cashFlows.at(-1)!.cumulativeCashFlow)).join("; ")}>
      <line x1="36" y1="28" x2="620" y2="28" className="sim-gridline"/><line x1="36" y1="104" x2="620" y2="104" className="sim-zero"/><line x1="36" y1="180" x2="620" y2="180" className="sim-gridline"/>
      {scenarios.map((s,i)=><path key={s.id} d={s.result.cashFlows.map((row,index)=>`${index===0?"M":"L"}${36+row.year/horizon*584},${104-row.cumulativeCashFlow/scale*76}`).join(" ")} stroke={colors[i]} strokeDasharray={dashes[i]} strokeWidth="2.5" fill="none" strokeLinecap="round"/>)}
      <text x="36" y="20">{money(scale)}</text><text x="6" y="108">$0</text><text x="36" y="195">{money(-scale)}</text><text x="36" y="229">Year 0</text><text x="620" y="229" textAnchor="end">Year {horizon}</text>
    </svg>
    <div className="compare-legend">{scenarios.map((s,i)=><span key={s.id}><svg width="24" height="8" aria-hidden="true"><line x1="1" x2="23" y1="4" y2="4" stroke={colors[i]} strokeWidth="2.5" strokeDasharray={dashes[i]}/></svg>{s.name}</span>)}</div>
  </figure>;
}
function ScenarioTable({comparison}:{comparison:ComparisonResult}){
  const scenarios=[comparison.baseline,...comparison.alternatives.map(a=>a.scenario)];
  const rows:{label:string;value:(run:SimulationResult)=>string}[]=[
    {label:"NPV",value:r=>money(r.netPresentValue)},
    {label:"Initial capital cost",value:r=>money(r.initialCapex)},
    {label:"Annual cash flow",value:r=>money(r.annualOperatingCashFlow)},
    {label:"Annual throughput",value:r=>`${number(r.annualThroughput)} ${r.inputs.unit}`},
    {label:"Ending cumulative cash flow",value:r=>money(r.cashFlows.at(-1)!.cumulativeCashFlow)},
    {label:"Simple payback",value:r=>r.undiscountedPaybackYears===null?"Not reached":`${number(r.undiscountedPaybackYears)} years`},
    {label:"Annual capacity",value:r=>`${number(r.inputs.capacity)} ${r.inputs.unit}`},
    {label:"Utilization",value:r=>`${number(r.inputs.utilization)}%`},
    {label:"Capital cost per km",value:r=>`${money(r.inputs.capexPerKm)}/km`},
    {label:"Fixed operating cost",value:r=>`${money(r.inputs.annualFixedOpex)}/year`},
    {label:"Service fee",value:r=>`$${number(r.inputs.serviceFee)}/${r.billingUnit}`},
    {label:"Variable operating cost",value:r=>`$${number(r.inputs.variableOpex)}/${r.billingUnit}`},
    {label:"Discount rate",value:r=>`${number(r.inputs.discountRate)}%`},
    {label:"Operating horizon",value:r=>`${r.inputs.horizonYears} years`},
  ];
  return <div className="comparison-table-scroll" tabIndex={0} role="region" aria-label="Scenario metrics table"><table className="comparison-table"><caption>Scenario metrics and assumptions · constant USD</caption><thead><tr><th scope="col">Metric</th>{scenarios.map((s,i)=><th key={s.id} scope="col"><span className="compare-dot" style={{background:colors[i]}}/>{s.name}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th>{scenarios.map(s=><td key={s.id}>{row.value(s.result)}</td>)}</tr>)}{([["Δ NPV","netPresentValue"],["Δ capital cost","initialCapex"],["Δ annual cash flow","annualOperatingCashFlow"]] as const).map(([label,key])=><tr key={key} className="compare-delta"><th scope="row">{label}</th><td>—</td>{comparison.alternatives.map(a=><td key={a.scenario.id}>{signed(a.delta[key]!)}</td>)}</tr>)}</tbody></table></div>;
}
function Sensitivity({comparison}:{comparison:ComparisonResult}){
 const max=Math.max(1,...comparison.sensitivity.flatMap(s=>[Math.abs(s.lowDelta),Math.abs(s.highDelta)]));
 return <div className="sensitivity-panel"><div className="compare-subhead"><h3><ChartNoAxesColumnIncreasing size={16}/> One-at-a-time NPV sensitivity</h3><span>±{comparison.sensitivityPercent}% relative change</span></div>
  <p className="sim-note">Each row varies one baseline input independently; all other values remain fixed. The bars show change from baseline NPV, not probabilities.</p>
  <div className="sensitivity-axis"><span>−{money(max)}</span><span>$0</span><span>+{money(max)}</span></div>
  <div className="sensitivity-list">{comparison.sensitivity.map(row=><div className="sensitivity-row" key={row.field}><div className="sensitivity-title"><strong>{row.label}</strong><small>{number(row.baselineValue)} {row.unit}{row.bounded?" · bounded":""}</small></div>
    <div className="sensitivity-track" aria-hidden="true">{[row.lowDelta,row.highDelta].map((delta,i)=><span key={i} className={`sensitivity-bar sensitivity-bar-${i}`} style={{left:`${delta<0?50-Math.abs(delta)/max*50:50}%`,width:`${Math.abs(delta)/max*50}%`}}/>)}</div>
    <div className="sensitivity-labels"><span>Low {number(row.lowValue)} → {signed(row.lowDelta)}</span><span>High {number(row.highValue)} → {signed(row.highDelta)}</span></div></div>)}</div>
  <div className="compare-legend"><span><i className="sensitivity-key low"/>Lower input</span><span><i className="sensitivity-key high"/>Higher input</span></div>
  <details className="sim-table-wrap"><summary>View sensitivity values</summary><div className="comparison-table-scroll" tabIndex={0} role="region" aria-label="Sensitivity results table"><table className="comparison-table"><caption>Actual inputs and modeled NPV (USD million)</caption><thead><tr><th scope="col">Parameter</th><th scope="col">Low input</th><th scope="col">Low NPV</th><th scope="col">High input</th><th scope="col">High NPV</th></tr></thead><tbody>{comparison.sensitivity.map(row=><tr key={row.field}><th scope="row">{row.label}</th><td>{number(row.lowValue)} {row.unit}</td><td>{money(row.lowNpv)}</td><td>{number(row.highValue)} {row.unit}</td><td>{money(row.highNpv)}</td></tr>)}</tbody></table></div></details>
 </div>;
}
export type ComparisonHandle={snapshot:()=>Pick<SavedAnalysis,"baseline"|"alternatives"|"percent">};
export function ScenarioComparison({lastRun,stale,initial,ref}:{lastRun:SimulationResult;stale:boolean;initial?:SavedAnalysis;ref?:Ref<ComparisonHandle>}){
  const [baseline,setBaseline]=useState(()=>initial?captureScenario(initial.baseline.id,initial.baseline.name,runSimulation(initial.baseline.inputs)):captureScenario("baseline","Example baseline",lastRun));
  const [alternatives,setAlternatives]=useState<ScenarioSnapshot[]>(()=>initial?initial.alternatives.map(s=>captureScenario(s.id,s.name,runSimulation(s.inputs))):[presetScenario(baseline,"optimistic",20,"alternative-1"),presetScenario(baseline,"pessimistic",20,"alternative-2")]);
  const [percent,setPercent]=useState<SensitivityPercent>(initial?.percent??20);
  const [name,setName]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState(initial?"Saved comparison restored.":"Illustrative baseline and two bundled examples are loaded.");
  const nextId=useRef(Math.max(2,...alternatives.map(s=>Number(/^alternative-(\d+)$/.exec(s.id)?.[1]??0)))+1);
  useImperativeHandle(ref,()=>({snapshot:()=>({baseline:{id:baseline.id,name:baseline.name,inputs:baseline.result.inputs},alternatives:alternatives.map(s=>({id:s.id,name:s.name,inputs:s.result.inputs})),percent})}),[baseline,alternatives,percent]);
  const comparison=useMemo(()=>compareScenarios(baseline,alternatives,percent),[baseline,alternatives,percent]);
  const incompatible=compatibilityReason(baseline.result.inputs,lastRun.inputs);
  const replaceBaseline=()=>{setBaseline(captureScenario("baseline","Captured baseline",lastRun));setAlternatives([]);setError("");setNotice("Last completed run captured as baseline; prior alternatives cleared.");};
  const addAlternative=(snapshot:ScenarioSnapshot)=>{
    compareScenarios(baseline,[...alternatives,snapshot],percent);
    setAlternatives(old=>[...old,snapshot]);nextId.current++;setError("");setNotice(`${snapshot.name} added to comparison.`);
  };
  const capture=()=>{try{if(incompatible)throw new Error(incompatible);addAlternative(captureScenario(`alternative-${nextId.current}`,name||`Alternative ${nextId.current}`,lastRun));setName("");}catch(err){setError(err instanceof Error?err.message:"Unable to capture run.");}};
  const preset=(direction:"optimistic"|"pessimistic")=>{try{addAlternative(presetScenario(baseline,direction,percent,`alternative-${nextId.current}`));}catch(err){setError(err instanceof Error?err.message:"Unable to generate preset.");}};
  const download=()=>{const url=URL.createObjectURL(new Blob([exportComparison(comparison)],{type:"application/json"}));const link=document.createElement("a");link.href=url;link.download="atlas-comparison-v1.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  return <section className="panel scenario-comparison" id="scenario-comparison" aria-label="Scenario comparison">
    <SectionHeading icon={<GitCompareArrows size={18}/>} action={<span className="catalog-count">{alternatives.length+1} {alternatives.length===0?"scenario":"scenarios"} · changes local until saved</span>}>Scenario comparison</SectionHeading>
    <div className="compare-toolbar"><div><strong>{baseline.result.inputs.source.name}</strong><p>{baseline.result.inputs.unit} · {baseline.result.inputs.horizonYears}-year common horizon · {baseline.result.modelVersion}</p></div><button className="secondary-button" type="button" onClick={download}><Download size={15}/> Export comparison JSON</button></div>
    <div className="compare-controls">
      <div className="compare-capture"><h3>Capture last completed run</h3><p className="sim-note">{stale?"Model inputs changed. Capture uses the last completed run, not unsaved changes.":"Capture a completed simulation as a baseline or alternative. Captures are detached snapshots."}</p><button type="button" className="secondary-button" onClick={replaceBaseline}>Replace baseline &amp; clear alternatives</button><label className="corridor-field">Alternative name<input value={name} maxLength={60} placeholder="e.g. Higher service fee" onChange={e=>{setName(e.target.value);setError("");}}/></label><button className="secondary-button" type="button" disabled={alternatives.length>=MAX_ALTERNATIVES||!!incompatible} onClick={capture}><Plus size={15}/> Capture alternative</button>{incompatible&&<p className="sim-note">{incompatible}</p>}</div>
      <div className="compare-capture"><h3>Illustrative presets &amp; sensitivity</h3><label className="select-field">Sensitivity range<select value={percent} onChange={e=>setPercent(Number(e.target.value) as SensitivityPercent)}>{SENSITIVITY_PERCENTS.map(p=><option key={p} value={p}>±{p}%</option>)}</select></label><p className="sim-note">Optimistic increases utilization and service fee and lowers capital, fixed and variable costs. Pessimistic does the reverse. Values are bounded; capacity, discount rate and horizon remain fixed. Changing range does not alter saved presets.</p><div className="compare-preset-buttons"><button type="button" className="secondary-button" disabled={alternatives.length>=MAX_ALTERNATIVES} onClick={()=>preset("optimistic")}>Add optimistic</button><button type="button" className="secondary-button" disabled={alternatives.length>=MAX_ALTERNATIVES} onClick={()=>preset("pessimistic")}>Add pessimistic</button></div></div>
      <div className="compare-capture compare-collection"><h3>Saved comparison</h3><div className="compare-saved"><span className="compare-dot" style={{background:colors[0]}}/><span>{baseline.name}<small>NPV {money(baseline.result.netPresentValue)}</small></span><span className="evidence-chip hypothetical">Baseline</span></div>{comparison.alternatives.map(({scenario,delta},i)=><div className="compare-saved" key={scenario.id}><span className="compare-dot" style={{background:colors[i+1]}}/><span>{scenario.name}<small>Δ NPV {signed(delta.netPresentValue!)}</small></span><button type="button" className="icon-button" aria-label={`Remove ${scenario.name}`} onClick={()=>{setAlternatives(old=>old.filter(s=>s.id!==scenario.id));setError("");setNotice(`${scenario.name} removed.`);}}><Trash2 size={15}/></button></div>)}</div>
      {error&&<p className="import-error" role="alert">{error}</p>}<p className="compare-notice" role="status">{notice}</p>
    </div>
    <div className="compare-output"><ComparisonChart comparison={comparison}/><ScenarioTable comparison={comparison}/>{comparison.alternatives.some(a=>a.scenario.result.inputs.discountRate!==baseline.result.inputs.discountRate)&&<p className="sim-note compare-warning">Discount rates differ. NPV differences include the effect of those different rates.</p>}<Sensitivity comparison={comparison}/></div>
  </section>;
}
