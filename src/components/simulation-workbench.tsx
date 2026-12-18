"use client";
import { useImperativeHandle,useRef,useState,type Ref } from "react";
import { Activity, Calculator, Download, Play } from "lucide-react";
import { billingUnit,defaultDraft,exampleSource,exportSimulation,MODEL_VERSION,parseSimulationDraft,runSimulation,snapshotMatches,sourceFromCorridor,type SimulationDraft,type SimulationResult } from "@/src/domain/simulation";
import type { CapacityUnit,Corridor } from "@/src/domain/corridors";
import { ScenarioComparison,type ComparisonHandle } from "./scenario-comparison";
import type {SavedAnalysis} from "@/src/domain/workspace";
import { SectionHeading,StatusBadge } from "./ui";

const number=(value:number,max=2)=>new Intl.NumberFormat("en-US",{maximumFractionDigits:max}).format(value===0?0:value);
const money=(amount:number)=>`${amount<0?"−":""}$${number(Math.abs(amount))}M`;
const initialResult=()=>runSimulation(parseSimulationDraft(defaultDraft,exampleSource,"Mt/year"));
function Metric({label,value,detail}:{label:string;value:string;detail:string}){
  return <div className="sim-metric"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}
function CashFlow({result}:{result:SimulationResult}){
  const values=result.cashFlows,max=Math.max(1,...values.map(row=>Math.abs(row.cumulativeCashFlow)));
  const path=values.map((row,index)=>`${index===0?"M":"L"}${36+row.year/result.inputs.horizonYears*584},${104-row.cumulativeCashFlow/max*76}`).join(" ");
  return <figure className="sim-chart" aria-label="Cumulative undiscounted cash flow by operating year">
    <figcaption><span><Activity size={16}/> Cumulative cash flow</span><small>USD million · undiscounted</small></figcaption>
    <svg viewBox="0 0 656 235" role="img" aria-label={`Cumulative cash flow begins at ${money(values[0].cumulativeCashFlow)} and ends at ${money(values.at(-1)!.cumulativeCashFlow)}.`}>
      <line x1="36" y1="28" x2="620" y2="28" className="sim-gridline"/>
      <line x1="36" y1="104" x2="620" y2="104" className="sim-zero"/>
      <line x1="36" y1="180" x2="620" y2="180" className="sim-gridline"/>
      <path d={`M36,104 ${path} L620,104 Z`.replace(" M"," L")} className="sim-area"/>
      <path d={path} className="sim-curve"/>
      <text x="36" y="20">{money(max)}</text><text x="6" y="108">$0</text><text x="36" y="195">{money(-max)}</text>
      <text x="36" y="229">Year 0</text><text x="620" y="229" textAnchor="end">Year {result.inputs.horizonYears}</text>
    </svg>
    <details className="sim-table-wrap"><summary>View annual cash flow table ({values.length} years)</summary><div className="sim-table-scroll"><table><caption className="visually-hidden">Annual modeled cash flows in USD million</caption><thead><tr><th scope="col">Year</th><th scope="col">Net</th><th scope="col">Discounted</th><th scope="col">Cumulative</th></tr></thead><tbody>{values.map(row=><tr key={row.year}><th scope="row">{row.year}</th><td>{money(row.netCashFlow)}</td><td>{money(row.discountedCashFlow)}</td><td>{money(row.cumulativeCashFlow)}</td></tr>)}</tbody></table></div></details>
  </figure>;
}
export type AnalysisHandle={snapshot:()=>SavedAnalysis};
export function SimulationWorkbench({corridors,initial,ref}:{corridors:readonly Corridor[];initial?:SavedAnalysis;ref?:Ref<AnalysisHandle>}){
  const comparisonRef=useRef<ComparisonHandle>(null);
  const [sourceId,setSourceId]=useState(initial?.lastRun.source.id??exampleSource.id);
  const [unit,setUnit]=useState<CapacityUnit>(initial?.lastRun.unit??"Mt/year");
  const [draft,setDraft]=useState<SimulationDraft>(()=>initial?Object.fromEntries(Object.keys(defaultDraft).map(key=>[key,String(initial.lastRun[key as keyof SimulationDraft])])) as SimulationDraft:{...defaultDraft});
  const [result,setResult]=useState<SimulationResult>(()=>initial?runSimulation(initial.lastRun):initialResult());
  const [error,setError]=useState("");
  useImperativeHandle(ref,()=>({snapshot:()=>{if(!comparisonRef.current)throw new Error("Analysis not ready.");return {modelVersion:MODEL_VERSION,lastRun:result.inputs,...comparisonRef.current.snapshot()};}}),[result]);
  const corridor=corridors.find(item=>item.id===sourceId);
  const source=sourceId===exampleSource.id?exampleSource:corridor?sourceFromCorridor(corridor):null;
  let current=null,validity="";
  try{if(!source)throw new Error("The selected corridor was deleted. Choose another source.");current=parseSimulationDraft(draft,source,unit);}catch(problem){validity=problem instanceof Error?problem.message:"Check model inputs.";}
  const stale=!current||!snapshotMatches(result,current);
  const selectSource=(id:string)=>{
    setSourceId(id);setError("");
    const selected=corridors.find(c=>c.id===id);
    setUnit(selected?.assumptions?.unit??"Mt/year");
    setDraft(id===exampleSource.id?{...defaultDraft}:{...defaultDraft,capacity:selected?.assumptions?String(selected.assumptions.capacity):"",utilization:selected?.assumptions?String(selected.assumptions.utilization):""});
  };
  const field=(key:keyof SimulationDraft,label:string,help:string)=><label className="corridor-field sim-field">{label}<input aria-label={label} aria-describedby={`simulation-help-${key}`} inputMode="decimal" value={draft[key]} onChange={e=>{setDraft(old=>({...old,[key]:e.target.value}));setError("");}}/><small id={`simulation-help-${key}`}>{help}</small></label>;
  const download=()=>{
    const url=URL.createObjectURL(new Blob([exportSimulation(result)],{type:"application/json"}));const link=document.createElement("a");
    link.href=url;link.download="atlas-simulation-v1.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return <><section className="panel simulation-panel" id="simulation-engine" aria-label="Economic simulation">
    <SectionHeading icon={<Calculator size={18}/>} action={<StatusBadge>Model v1.0.0</StatusBadge>}>Economic simulation</SectionHeading>
    <div className="sim-intro"><p>Model a hypothetical corridor using explicit assumptions. Values are fictional inputs, not market estimates or investment recommendations.</p><span className="sim-version">{MODEL_VERSION}</span></div>
    <div className="sim-layout">
      <form className="sim-form" noValidate onSubmit={e=>{e.preventDefault();if(!current){setError(validity);return;}setResult(runSimulation(current));setError("");}}>
        <h3>Model inputs</h3>
        <label className="select-field sim-source">Model source<select value={sourceId} onChange={e=>selectSource(e.target.value)}><option value={exampleSource.id}>{exampleSource.name}</option>{!source&&<option value={sourceId}>Deleted corridor (select another)</option>}{corridors.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <div className="sim-source-summary">{source?<><strong>{number(source.lengthKm)} km</strong><span>{source.kind==="example"?"Assumed length":"Spherical waypoint length"} · {source.category}</span></>:<span>Source no longer exists</span>}</div>
        {corridor&&<button className="secondary-button sim-reload" type="button" onClick={()=>selectSource(corridor.id)}>Reload corridor assumptions &amp; example costs</button>}
        <p className="sim-note">Selecting a corridor copies its saved capacity and utilization. All cost and fee defaults are illustrative; edit them before running. This never changes the saved corridor.</p>
        <div className="sim-fields">
          <label className="select-field">Model capacity unit<select value={unit} onChange={e=>{setUnit(e.target.value as CapacityUnit);setError("");setDraft(old=>({...old,capacity:"",serviceFee:"",variableOpex:""}));}}><option value="Mt/year">Mt/year</option>{source?.category==="energy"&&<option value="bcm/year">bcm/year</option>}</select></label>
          {field("capacity","Model annual capacity",unit)}
          {field("utilization","Model utilization","% of capacity")}
          {field("capexPerKm","Capital cost per km","USD million/km")}
          {field("annualFixedOpex","Annual fixed operating cost","USD million/year")}
          {field("serviceFee","Service fee",`USD/${billingUnit(unit)}`)}
          {field("variableOpex","Variable operating cost",`USD/${billingUnit(unit)}`)}
          {field("discountRate","Discount rate","% annually")}
          {field("horizonYears","Operating horizon","1–40 whole years")}
        </div>
        <button className="primary-button" type="submit"><Play size={16}/> Run simulation</button>
        {error&&<p className="import-error" role="alert">{error}</p>}
        <p className="sim-note">Constant volume and real USD; year 0 capital cost; annual cash flow at year end. No tax, debt, inflation, construction schedule or residual value.</p>
      </form>
      <div className="sim-results">
        <div className="sim-result-head"><div><h3>Last run</h3><p>{result.inputs.source.name} · {result.inputs.horizonYears} years</p></div><button type="button" className="secondary-button" onClick={download}><Download size={15}/> Export run JSON</button></div>
        <p className={`sim-run-status ${stale?"sim-stale":""}`} role="status">{stale?"Inputs changed · results still show the last run":"Results match current inputs"}</p>
        <div className="sim-metrics">
          <Metric label="Annual throughput" value={`${number(result.annualThroughput)} ${result.inputs.unit}`} detail={`${number(result.inputs.utilization)}% utilization`}/>
          <Metric label="Initial capital cost" value={money(result.initialCapex)} detail="Year 0"/>
          <Metric label="Annual service revenue" value={money(result.annualRevenue)} detail="Constant volume × fee"/>
          <Metric label="Annual operating cost" value={money(result.annualOperatingCost)} detail="Fixed + variable"/>
          <Metric label="Annual operating cash flow" value={money(result.annualOperatingCashFlow)} detail="Revenue − operating costs"/>
          <Metric label="Net present value" value={money(result.netPresentValue)} detail={`${number(result.inputs.discountRate)}% discount rate`}/>
          <Metric label="Simple payback" value={result.undiscountedPaybackYears===null?"Not reached":`${number(result.undiscountedPaybackYears)} years`} detail="Undiscounted · within horizon"/>
          <Metric label="Ending cumulative cash flow" value={money(result.cashFlows.at(-1)!.cumulativeCashFlow)} detail={`Year ${result.inputs.horizonYears} · undiscounted`}/>
        </div>
        <CashFlow result={result}/>
        <p className="sim-note">Results are a single-corridor arithmetic model. Positive cash flow does not demonstrate feasibility, profitability in practice or economic benefit.</p>
      </div>
    </div>
  </section><ScenarioComparison ref={comparisonRef} initial={initial} lastRun={result} stale={stale}/></>;
}
