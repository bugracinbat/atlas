"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowUpRight,Route,Play,Compass,X} from "lucide-react";
import {createFlagshipDemo} from "../domain/demo";
import type {WorkspaceSnapshot} from "../domain/workspace";
import {SectionHeading} from "./ui";

const steps=[
  {title:"Explore the route",href:"#atlas-map",detail:"Inspect the fictional rail link and cyan schematic path."},
  {title:"Change the timeline",href:"#temporal-intelligence",detail:"Move before 2027 to hide the fictional link; return to 2035."},
  {title:"Test network resilience",href:"#network-analytics",detail:"Omit the illustrative link and compare connectivity."},
  {title:"Run the economics",href:"#simulation-engine",detail:"Change fictional assumptions and explicitly run the model."},
  {title:"Compare scenarios",href:"#scenario-comparison",detail:"Inspect the baseline, alternatives and sensitivity; export JSON."},
] as const;
export function FlagshipDemo({onLoad,disabled=false,resetToken=0}:{onLoad:(snapshot:WorkspaceSnapshot)=>void;disabled?:boolean;resetToken?:number}){
  const [confirm,setConfirm]=useState(false),[loaded,setLoaded]=useState(false),[error,setError]=useState("");
  const [lastReset,setLastReset]=useState(resetToken);
  if(lastReset!==resetToken){setLastReset(resetToken);setLoaded(false);setConfirm(false);setError("");}
  const confirmation=useRef<HTMLButtonElement>(null),status=useRef<HTMLParagraphElement>(null),trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(confirm)confirmation.current?.focus();},[confirm]);
  useEffect(()=>{if(loaded)status.current?.focus();},[loaded]);
  function cancel(){setConfirm(false);requestAnimationFrame(()=>trigger.current?.focus());}
  function load(){try{onLoad(createFlagshipDemo());setError("");setLoaded(true);setConfirm(false);requestAnimationFrame(()=>status.current?.focus());}catch{setError("Demo could not load. Your current workspace was not changed.");setConfirm(false);}}
  return <section className="panel flagship-demo" aria-label="Flagship demo">
    <SectionHeading icon={<Compass size={18}/>} action={<span className="catalog-count">Guided scenario</span>}>Explore the Caspian experiment</SectionHeading>
    <div className="flagship-content">
      <div className="flagship-intro">
        <div><p>Load a fictional rail link, test its impact on regional connectivity, and compare transparent economic assumptions.</p><small>No real project, forecast or investment recommendation.</small></div>
        <button ref={trigger} type="button" className="primary-button flagship-load" onClick={()=>setConfirm(true)} disabled={confirm||disabled}><Play size={15}/>{loaded?"Reload demo":"Load guided demo"}</button>
      </div>
      {confirm&&<div className="flagship-confirm" role="group" aria-label="Confirm demo replacement"><p>Loading replaces the current in-memory workspace, including unsaved edits. Saved records remain untouched.</p><div><button ref={confirmation} type="button" className="secondary-button" disabled={disabled} onClick={load}>Load fictional workspace</button><button type="button" className="secondary-button" onClick={cancel}><X size={14}/> Cancel</button></div></div>}
      {loaded&&<div className="flagship-guide"><p ref={status} tabIndex={-1} role="status"><Route size={16}/> Demo loaded. Explore these steps, then change any assumption.</p><ol>{steps.map(step=><li key={step.href}><a href={step.href}>{step.title}<ArrowUpRight size={14}/></a><small>{step.detail}</small></li>)}</ol></div>}
      {error&&<p role="alert" className="model-error">{error}</p>}
    </div>
  </section>;
}
