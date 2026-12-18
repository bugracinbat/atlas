import { CanvasTexture, SRGBColorSpace } from "three";
import { geoEquirectangular, geoGraticule10, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { countryFeatures } from "./countries";
import { countryColor, type CountryOverlay } from "@/src/domain/countries";
import data from "world-atlas/countries-50m.json";
const world=data as unknown as Topology<{ countries: GeometryCollection; land: GeometryCollection }>;
const land=feature(world,world.objects.land);
const borders=mesh(world,world.objects.countries,(a,b)=>a!==b);
export function createTextures(size:number) {
  const canvas=document.createElement("canvas");canvas.width=size;canvas.height=size/2;
  const context=canvas.getContext("2d");if(!context)throw new Error("Canvas texture context unavailable");
  const projection=geoEquirectangular().scale(size/(2*Math.PI)).translate([size/2,size/4]);
  const path=geoPath(projection,context);
  const ocean=context.createLinearGradient(0,0,0,canvas.height);
  ocean.addColorStop(0,"#1b4057");ocean.addColorStop(.3,"#102e46");ocean.addColorStop(.65,"#0c263e");ocean.addColorStop(1,"#234254");
  context.fillStyle=ocean;context.fillRect(0,0,canvas.width,canvas.height);
  context.beginPath();path(land);
  const continent=context.createLinearGradient(0,0,0,canvas.height);
  continent.addColorStop(0,"#b1c9cc");continent.addColorStop(.25,"#47665f");continent.addColorStop(.46,"#5f7965");continent.addColorStop(.65,"#6b8771");continent.addColorStop(1,"#b4c9ca");
  context.fillStyle=continent;context.fill();
  context.strokeStyle="#87c5bf";context.lineWidth=size/1800;context.stroke();
  // Decorative procedural shading, not measured terrain or satellite imagery.
  const noiseCanvas=document.createElement("canvas");noiseCanvas.width=512;noiseCanvas.height=256;
  const noiseContext=noiseCanvas.getContext("2d");
  if(noiseContext){
    const pixels=noiseContext.createImageData(noiseCanvas.width,noiseCanvas.height);let random=1249;
    for(let i=0;i<pixels.data.length;i+=4){random=(random*1664525+1013904223)>>>0;const light=random%2===0;pixels.data[i]=light?203:6;pixels.data[i+1]=light?225:47;pixels.data[i+2]=light?197:52;pixels.data[i+3]=random%21;}
    noiseContext.putImageData(pixels,0,0);
    context.save();context.clip();context.drawImage(noiseCanvas,0,0,size,canvas.height);context.restore();
  }
  context.beginPath();path(geoGraticule10());context.strokeStyle="#b5e6ed20";context.lineWidth=.8;context.stroke();
  const overlay=document.createElement("canvas");overlay.width=size;overlay.height=size/2;
  const lineCtx=overlay.getContext("2d");if(!lineCtx)throw new Error("Boundary texture context unavailable");
  const linePath=geoPath(projection,lineCtx);
  lineCtx.beginPath();linePath(borders);lineCtx.lineWidth=size/1300;lineCtx.strokeStyle="#c4e3dfad";lineCtx.stroke();
  const base=new CanvasTexture(canvas);base.colorSpace=SRGBColorSpace;base.anisotropy=4;
  const boundary=new CanvasTexture(overlay);boundary.colorSpace=SRGBColorSpace;boundary.anisotropy=4;
  const thematicCanvas=document.createElement("canvas");thematicCanvas.width=size;thematicCanvas.height=size/2;
  const themeCtx=thematicCanvas.getContext("2d");if(!themeCtx)throw new Error("Country texture unavailable");
  const themePath=geoPath(projection,themeCtx);
  const thematic=new CanvasTexture(thematicCanvas);thematic.colorSpace=SRGBColorSpace;thematic.anisotropy=4;
  function updateCountry(id:string|null,overlay:CountryOverlay){
    themeCtx!.clearRect(0,0,size,size/2);
    for(const item of countryFeatures){
      const key=String(item.id),color=countryColor(key,overlay),active=key===id;
      if(!color&&!active)continue;
      themeCtx!.beginPath();themePath(item);
      if(color||(active&&overlay==="none")){themeCtx!.fillStyle=color??"#297d97";themeCtx!.globalAlpha=active?.95:.8;themeCtx!.fill();}
      if(active){themeCtx!.globalAlpha=1;themeCtx!.strokeStyle="#f0fdff";themeCtx!.lineWidth=size/600;themeCtx!.stroke();}
    }
    themeCtx!.globalAlpha=1;thematic.needsUpdate=true;
  }
  return {base,boundary,thematic,updateCountry};
}
