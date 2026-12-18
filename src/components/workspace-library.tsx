"use client";
import {useCallback,useEffect,useState} from "react";
import {Database,FolderOpen,Save,Trash2} from "lucide-react";
import {validateWorkspace,workspaceName,type WorkspaceRecord,type WorkspaceSnapshot,type WorkspaceSummary} from "@/src/domain/workspace";
import {SectionHeading} from "./ui";

async function request<T>(path:string,method="GET",data?:unknown):Promise<T>{
  let response:Response;
  try{response=await fetch("/api/workspaces"+path,{method,cache:"no-store",signal:AbortSignal.timeout(8000),...(data===undefined?{}:{headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})});}catch{throw new Error(method==="GET"?"Unable to reach workspace storage. Refresh the list to retry.":"Storage request interrupted. Refresh the list before retrying; the write may have completed.");}
  const result=await response.json();if(!response.ok)throw new Error(result.error??"Workspace request failed.");return result as T;
}
const staticDemo=process.env.NEXT_PUBLIC_ATLAS_STATIC_DEMO==="1";
export function WorkspaceLibrary({capture,onRestore,detachToken=0,onBusyChange}:{capture:()=>WorkspaceSnapshot;onRestore:(snapshot:WorkspaceSnapshot)=>void;detachToken?:number;onBusyChange?:(busy:boolean)=>void}){
  const [records,setRecords]=useState<WorkspaceSummary[]>([]);
  const [selected,setSelected]=useState("");
  const [active,setActive]=useState<WorkspaceSummary|null>(null);
  const [name,setName]=useState("");
  const [available,setAvailable]=useState(false);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState(staticDemo?"Public demo: session-only. No server storage or uploads.":"Checking local workspace storage…");
  const [error,setError]=useState("");
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [lastDetach,setLastDetach]=useState(detachToken);
  if(lastDetach!==detachToken){setLastDetach(detachToken);setSelected("");setActive(null);setName("");setConfirmDelete(false);setError("");if(available)setStatus("Demo detached from saved records. Save as a new workspace.");}
  const refresh=useCallback(async()=>{try{const result=await request<{workspaces:WorkspaceSummary[]}>("");setRecords(result.workspaces);setAvailable(true);setStatus("Local workspace storage ready.");}catch(e){setAvailable(false);setStatus(e instanceof Error?e.message:"Workspace storage unavailable.");}},[]);
  useEffect(()=>{if(!staticDemo)void refresh();},[refresh]);
  const execute=async(action:()=>Promise<void>)=>{setBusy(true);onBusyChange?.(true);setError("");setConfirmDelete(false);try{await action();}catch(e){setError(e instanceof Error?e.message:"Workspace request failed.");}finally{setBusy(false);onBusyChange?.(false);}};
  const storeRecord=(record:WorkspaceRecord)=>{const item:WorkspaceSummary={id:record.id,name:record.name,revision:record.revision,createdAt:record.createdAt,updatedAt:record.updatedAt};setRecords(old=>[item,...old.filter(r=>r.id!==item.id)]);setSelected(item.id);setActive(item);setName(item.name);return item;};
  const save=(update:boolean)=>execute(async()=>{const snapshot=validateWorkspace(capture()),label=workspaceName(name);
    const record=await request<WorkspaceRecord>(update&&active?"/"+active.id:"",update?"PUT":"POST",{name:label,snapshot,...(update&&active?{revision:active.revision}:{})});
    const item=storeRecord(record);setStatus(`Saved ${item.name} · revision ${item.revision}.`);
  });
  const load=()=>execute(async()=>{const record=await request<WorkspaceRecord>("/"+selected);onRestore(validateWorkspace(record.snapshot));const item=storeRecord(record);setStatus(`Loaded ${item.name} · revision ${item.revision}.`);});
  const remove=()=>execute(async()=>{const item=records.find(r=>r.id===selected);if(!item)return;await request("/"+item.id,"DELETE",{revision:item.revision});setRecords(old=>old.filter(r=>r.id!==item.id));if(active?.id===item.id)setActive(null);setSelected("");setStatus(`Deleted ${item.name}. Current work remains in memory.`);});
  const chosen=records.find(r=>r.id===selected);
  return <section className="panel workspace-library" aria-label="Saved workspaces">
    <SectionHeading icon={<Database size={18}/>} action={<span className="catalog-count">{staticDemo?"Public demo":available?"Local server storage":"Offline session"}</span>}>Saved workspaces</SectionHeading>
    {staticDemo?<div className="workspace-library-content"><p className="workspace-library-note" role="status">{status} Imported files and scenario changes stay in this browser session; export analysis JSON before leaving the page.</p></div>:<>
    <div className="workspace-library-content">
      <p className="workspace-library-note">Explicitly save committed corridors, schedules, imports, filters and completed analyses. Loading replaces the current in-memory workspace; unsaved drafts are not included.</p>
      <div className="workspace-library-controls">
        <label className="select-field">Workspace name<input maxLength={80} placeholder="e.g. Caspian alternatives" value={name} onChange={e=>setName(e.target.value)} disabled={!available||busy}/></label>
        <div className="workspace-library-actions"><button type="button" className="secondary-button" disabled={!available||busy||!name.trim()} onClick={()=>save(false)}><Save size={15}/> Save new workspace</button><button type="button" className="secondary-button" disabled={!available||busy||!active||!name.trim()} onClick={()=>save(true)}>Update saved workspace</button></div>
        <label className="select-field">Saved workspace<select value={selected} onChange={e=>{setSelected(e.target.value);setConfirmDelete(false);}} disabled={!available||busy}><option value="">Choose a workspace</option>{records.map(r=><option key={r.id} value={r.id}>{r.name} · r{r.revision}</option>)}</select></label>
        <div className="workspace-library-actions"><button type="button" className="secondary-button" disabled={!available||busy||!chosen} onClick={load}><FolderOpen size={15}/> Load workspace</button><button type="button" className="secondary-button" disabled={!available||busy||!chosen} onClick={()=>setConfirmDelete(true)}><Trash2 size={15}/> Delete workspace</button></div>
      </div>
      {confirmDelete&&chosen&&<div className="workspace-delete"><span>Delete saved workspace “{chosen.name}” permanently?</span><button type="button" className="secondary-button" onClick={remove}>Confirm deletion</button><button type="button" className="secondary-button" onClick={()=>setConfirmDelete(false)}>Cancel deletion</button></div>}
      <div className="workspace-library-status"><span role="status">{status}</span>{active&&<span className="catalog-count">Active: {active.name} · r{active.revision}</span>}<button type="button" className="text-button" disabled={busy} onClick={()=>void refresh()}>Refresh list</button></div>
      {error&&<p role="alert" className="import-error">{error}</p>}
    </div></>}
  </section>;
}
