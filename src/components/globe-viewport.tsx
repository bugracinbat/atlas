"use client";
import { useEffect, useRef } from "react";
import { createGlobeEngine, type GlobeEngine } from "@/src/geospatial/globe-engine";
import type { CountryOverlay } from "@/src/domain/countries";
import type { Coordinates } from "@/src/domain/scenario";
import type { PathSegment } from "@/src/domain/network";
import type { Asset } from "@/src/domain/assets";

type Props={networkSegments:readonly PathSegment[];picking:boolean;onWaypoint:(point:Coordinates)=>void;assets:readonly Asset[];boundaries:boolean;zoom:number;selected:string;resetKey:number;countryId:string|null;overlay:CountryOverlay;onCountry:(id:string)=>void;onSelect:(asset:Asset)=>void;onZoom:(zoom:number)=>void;onUnavailable:()=>void;onReady:()=>void};
export default function GlobeViewport(props:Props){
  const canvasRef=useRef<HTMLCanvasElement>(null),engineRef=useRef<GlobeEngine|null>(null),latest=useRef(props);
  useEffect(()=>{latest.current=props;},[props]);
  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    let engine:GlobeEngine;
    try{
      engine=createGlobeEngine(canvas,{waypoint:point=>{if(!latest.current.picking)return false;latest.current.onWaypoint(point);return true;},select:hub=>latest.current.onSelect(hub),country:id=>latest.current.onCountry(id),zoom:value=>latest.current.onZoom(value),unavailable:()=>latest.current.onUnavailable()});
    }catch{latest.current.onUnavailable();return;}
    engineRef.current=engine;
    engine.setAssets(latest.current.assets,latest.current.boundaries);engine.setPath(latest.current.networkSegments);engine.select(latest.current.selected);engine.setCountry(latest.current.countryId,latest.current.overlay,true);engine.setZoom(latest.current.zoom);
    latest.current.onReady();
    return()=>{engine.dispose();engineRef.current=null;};
  },[]);
  useEffect(()=>{engineRef.current?.setAssets(props.assets,props.boundaries);},[props.assets,props.boundaries]);
  useEffect(()=>{engineRef.current?.setPath(props.networkSegments);},[props.networkSegments]);
  const lastCountry=useRef(props.countryId);
  useEffect(()=>{const changed=lastCountry.current!==props.countryId;lastCountry.current=props.countryId;engineRef.current?.setCountry(props.countryId,props.overlay,changed);},[props.countryId,props.overlay]);
  const lastSelected=useRef(props.selected);
  useEffect(()=>{const changed=lastSelected.current!==props.selected;lastSelected.current=props.selected;engineRef.current?.select(props.selected,changed);},[props.selected]);
  useEffect(()=>{engineRef.current?.setZoom(props.zoom);},[props.zoom]);
  const lastReset=useRef(props.resetKey);
  useEffect(()=>{if(lastReset.current!==props.resetKey){lastReset.current=props.resetKey;engineRef.current?.reset();}},[props.resetKey]);
  return <canvas ref={canvasRef} className={`globe-canvas ${props.picking?"waypoint-picking":""}`} data-picking={props.picking?"true":"false"} data-engine="webgl" role="img" tabIndex={0} aria-label="Interactive 3D globe. Drag to rotate, scroll or pinch to zoom, or use arrow keys. Green documented links are documented operational, dashed blue links documented projects, amber hypothetical and violet unverified. Cyan overlay is a schematic graph path; curated energy and transport geometry is schematic. Use the map selection controls or select a feature or country from the workspace." />;
}
