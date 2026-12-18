"use client";
import {useEffect,useMemo,useState} from "react";
import {analyzeNetwork,emptyNetwork,preferNetworkWorker,type NetworkRequest,type NetworkAnalysis,type NetworkWorkerResponse} from "../domain/network-analysis";
export type AnalysisMode="direct"|"pending"|"worker"|"fallback"|"error";
type Completed={request:NetworkRequest;result:NetworkAnalysis;mode:AnalysisMode};
const safeAnalyze=(request:NetworkRequest):Completed=>{try{return {request,result:analyzeNetwork(request),mode:"direct"};}catch{return {request,result:emptyNetwork,mode:"error"};}};
export function useNetworkAnalysis(request:NetworkRequest):Completed{
  const large=preferNetworkWorker(request.assets);
  const direct=useMemo(()=>large?null:safeAnalyze(request),[large,request]);
  const [completed,setCompleted]=useState<Completed|null>(null);
  useEffect(()=>{
    if(!large)return;
    let active=true,worker:Worker|undefined,timer:ReturnType<typeof setTimeout>|undefined,finished=false;
    const stop=()=>{if(timer!==undefined)clearTimeout(timer);worker?.terminate();worker=undefined;};
    const finish=(result:NetworkAnalysis,mode:AnalysisMode)=>{if(!active||finished)return;finished=true;stop();setCompleted({request,result,mode});};
    const fallback=()=>{if(!active||finished)return;stop();const result=safeAnalyze(request);finish(result.result,result.mode==="error"?"error":"fallback");};
    try{
      worker=new Worker(new URL("../workers/network.worker.ts",import.meta.url),{type:"module"});
      worker.onmessage=(event:MessageEvent<NetworkWorkerResponse>)=>{if(event.data.ok)finish(event.data.result,"worker");else fallback();};
      worker.onerror=event=>{event.preventDefault();fallback();};
      worker.onmessageerror=fallback;
      timer=setTimeout(fallback,8000);
      worker.postMessage(request);
    }catch{timer=setTimeout(fallback,0);}
    return()=>{active=false;stop();};
  },[large,request]);
  if(direct)return direct;
  // Never show a result or map highlight from a superseded request.
  return completed?.request===request?completed:{request,result:emptyNetwork,mode:"pending"};
}
