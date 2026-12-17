"use client";
import { useEffect, useRef } from "react";
import { createGlobeEngine, type GlobeEngine } from "@/src/geospatial/globe-engine";
import type { Asset } from "@/src/domain/assets";

type Props={assets:readonly Asset[];boundaries:boolean;zoom:number;selected:string;resetKey:number;onSelect:(asset:Asset)=>void;onZoom:(zoom:number)=>void;onUnavailable:()=>void;onReady:()=>void};
export default function GlobeViewport(props:Props){
  const canvasRef=useRef<HTMLCanvasElement>(null),engineRef=useRef<GlobeEngine|null>(null),latest=useRef(props);
  useEffect(()=>{latest.current=props;},[props]);
  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    let engine:GlobeEngine;
    try{
      engine=createGlobeEngine(canvas,{select:hub=>latest.current.onSelect(hub),zoom:value=>latest.current.onZoom(value),unavailable:()=>latest.current.onUnavailable()});
    }catch{latest.current.onUnavailable();return;}
    engineRef.current=engine;
    engine.setAssets(latest.current.assets,latest.current.boundaries);engine.select(latest.current.selected);engine.setZoom(latest.current.zoom);
    latest.current.onReady();
    return()=>{engine.dispose();engineRef.current=null;};
  },[]);
  useEffect(()=>{engineRef.current?.setAssets(props.assets,props.boundaries);},[props.assets,props.boundaries]);
  const lastSelected=useRef(props.selected);
  useEffect(()=>{const changed=lastSelected.current!==props.selected;lastSelected.current=props.selected;engineRef.current?.select(props.selected,changed);},[props.selected]);
  useEffect(()=>{engineRef.current?.setZoom(props.zoom);},[props.zoom]);
  const lastReset=useRef(props.resetKey);
  useEffect(()=>{if(lastReset.current!==props.resetKey){lastReset.current=props.resetKey;engineRef.current?.reset();}},[props.resetKey]);
  return <canvas ref={canvasRef} className="globe-canvas" data-engine="webgl" role="img" tabIndex={0} aria-label="Interactive 3D globe. Drag to rotate, scroll or pinch to zoom, or use arrow keys. Amber links are hypothetical; violet assets are unverified. Search or select a feature from the workspace." />;
}
