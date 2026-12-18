"use client";
import { useEffect, useRef } from "react";
import { geoGraticule10, geoPath, geoMercator, geoOrthographic, geoDistance } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { Feature, Geometry, GeoJsonProperties } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";
import worldData from "world-atlas/countries-110m.json";
import type { PathSegment } from "@/src/domain/network";
import type { Coordinates } from "@/src/domain/scenario";
import { assetAnchor, mapStyles, assetStyleKey, type Asset } from "@/src/domain/assets";
import { countryAt,countryCenter } from "@/src/geospatial/countries";
import { countryColor,type CountryOverlay } from "@/src/domain/countries";
import { GLOBE_CENTER } from "@/src/geospatial/sphere";

const world = worldData as unknown as Topology<{ countries: GeometryCollection; land: GeometryCollection }>;
const land = feature(world, world.objects.land);
const borders = mesh(world, world.objects.countries, (a,b) => a !== b);
const grid = geoGraticule10();
const countries = feature(world, world.objects.countries).features;
const countryNames: {name:string; at: Coordinates}[] = [
  {name:"TÜRKİYE",at:[35,38.3]},{name:"GEORGIA",at:[43.4,42.6]},{name:"AZERBAIJAN",at:[48.1,41.2]},
  {name:"RUSSIA",at:[49,48.7]},{name:"KAZAKHSTAN",at:[66,47]},{name:"IRAN",at:[54,32.9]},
  {name:"TURKMENISTAN",at:[58,38.9]},{name:"UZBEKISTAN",at:[64,42.4]},{name:"IRAQ",at:[43,33.3]},
  {name:"UKRAINE",at:[31,48]},{name:"SYRIA",at:[38,35]},{name:"ARMENIA",at:[44.5,39.6]},
];
type MapProps = { networkSegments:readonly PathSegment[];picking:boolean;onWaypoint:(point:Coordinates)=>void;assets:readonly Asset[];boundaries:boolean;view:"region"|"globe";zoom:number;selected:Asset|null;resetKey:number;countryId:string|null;overlay:CountryOverlay;onCountry:(id:string)=>void;onSelect:(asset:Asset)=>void };
export function MapPreview({ networkSegments,picking,onWaypoint,assets,boundaries,view,zoom,selected,resetKey,countryId,overlay,onCountry,onSelect }: MapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef=useRef<{asset:Asset;x:number;y:number}[]>([]);
  const linesRef=useRef<{asset:Asset;path:Path2D}[]>([]);
  const centerRef=useRef<Coordinates>((countryId?countryCenter(countryId):null)??(selected?assetAnchor(selected):GLOBE_CENTER));
  const lastCountry=useRef(countryId);
  const inverseRef=useRef<((x:number,y:number)=>Coordinates|null)|null>(null);
  const lastSelected=useRef(selected?.id);const lastReset=useRef(resetKey);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if(lastSelected.current!==selected?.id){lastSelected.current=selected?.id;if(selected)centerRef.current=assetAnchor(selected);}
    if(lastCountry.current!==countryId){lastCountry.current=countryId;const center=countryId?countryCenter(countryId):selected?assetAnchor(selected):null;if(center)centerRef.current=center;}
    if(lastReset.current!==resetKey){lastReset.current=resetKey;centerRef.current=GLOBE_CENTER;}
    function draw() {
      if (!canvas || !ctx) return;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth=Math.round(width*dpr),pixelHeight=Math.round(height*dpr);
      if(canvas.width!==pixelWidth||canvas.height!==pixelHeight){canvas.width=pixelWidth;canvas.height=pixelHeight;}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);ctx.lineCap="butt";
      const center=centerRef.current;
      const projection = view === "region"
        ? geoMercator().center(center).translate([width*.5,height*.51]).scale(Math.min(width/1.03,height/.58)*zoom)
        : geoOrthographic().rotate([-center[0],-center[1]]).translate([width*.5,height*.5]).scale(Math.min(width,height)*.44*zoom).clipAngle(90);
      inverseRef.current=(x,y)=>{if(view==="globe"&&Math.hypot(x-width*.5,y-height*.5)>Math.min(width,height)*.44*zoom)return null;const point=projection.invert?.([x,y]);return point&&point.every(Number.isFinite)?point:null;};
      const path = geoPath(projection,ctx);
      const visible = (p: Coordinates) => view === "region" || geoDistance(center,p) < Math.PI/2;
      const trace = (shape: Parameters<typeof path>[0], fill?: string, stroke?: string, weight=1) => {
        ctx.beginPath(); path(shape);
        if(fill){ctx.fillStyle=fill;ctx.fill();}
        if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=weight;ctx.stroke();}
      };
      const backdrop=ctx.createRadialGradient(width*.54,height*.45,0,width*.54,height*.45,Math.max(width,height)*.75);
      backdrop.addColorStop(0,"#122b3d");backdrop.addColorStop(.7,"#091b2b");backdrop.addColorStop(1,"#050e18");
      ctx.fillStyle=backdrop;ctx.fillRect(0,0,width,height);
      if(view==="globe"){ctx.shadowColor="#35d2e9";ctx.shadowBlur=22;trace({type:"Sphere"},"#102f43","#397687",1);ctx.shadowBlur=0;}
      trace(grid,undefined,"#31506160",.7);
      trace(land,"#193b42","#48717a",.7);
      const colors=["#1b3d43","#203f45","#29484a","#1e3941","#244247","#253d41"];
      if(boundaries) countries.forEach((country: Feature<Geometry,GeoJsonProperties>,i:number)=>trace(country,colors[i%colors.length]));
      countries.forEach(country=>{const id=String(country.id),color=countryColor(id,overlay),active=id===countryId;if(color||active)trace(country,color??(overlay==="none"?"#297d97":undefined),active?"#f0fdff":undefined,active?2:1);});
      if(boundaries)trace(borders,undefined,"#73929a9c",.65);
      trace(grid,undefined,"#8ab5b516",.6);
      if(view==="region" && width>=560) {
        ctx.font="600 10px system-ui";ctx.textAlign="center";ctx.fillStyle="#b6ccd0a8";
        countryNames.forEach(({name,at})=>{const point=projection(at);if(point)ctx.fillText(name,point[0],point[1]);});
        ctx.fillStyle="#85cee2a0";ctx.font="italic 12px system-ui";
        for(const [name,at] of [["Black Sea",[34,43.5]],["Caspian Sea",[51,43.3]]] as [string,Coordinates][]) {const p=projection(at);if(p)ctx.fillText(name,p[0],p[1]);}
      }
      linesRef.current=[];pointsRef.current=[];
      const svgPath=geoPath(projection);
      for(const asset of assets){
        if(asset.geometry.type!=="LineString")continue;
        const style=mapStyles[assetStyleKey(asset)],active=asset.id===selected?.id,color=active?"#ffffff":style.color;
        ctx.setLineDash([...style.dash]);ctx.lineCap="round";
        ctx.shadowBlur=active?8:4;ctx.shadowColor=color;trace(asset.geometry,undefined,color,active?3:2);
        ctx.shadowBlur=0;ctx.setLineDash([]);
        const svg=svgPath(asset.geometry);if(svg&&!asset.id.startsWith("draft-"))linesRef.current.push({asset,path:new Path2D(svg)});
      }
      for(const segment of networkSegments){ctx.setLineDash([4,3]);ctx.lineCap="round";ctx.shadowBlur=6;ctx.shadowColor="#22d3ee";trace({type:"LineString",coordinates:[segment.from,segment.to]},undefined,"#76e6f4",3.5);ctx.shadowBlur=0;ctx.setLineDash([]);}
      canvas.dataset.pathSegments=String(networkSegments.length);
      const placed:{x:number;y:number;width:number}[]=[];
      for(const asset of assets){
        if(asset.geometry.type!=="Point")continue;
        const p=projection(asset.geometry.coordinates);if(!p||!visible(asset.geometry.coordinates))continue;
        const [x,y]=p;if(x<6||x>width-6||y<6||y>height-6)continue;
        if(!asset.id.startsWith("draft-"))pointsRef.current.push({asset,x,y});const active=asset.id===selected?.id,color=mapStyles[assetStyleKey(asset)].color;
        ctx.beginPath();ctx.arc(x,y,active?10:7,0,Math.PI*2);ctx.fillStyle=color+"38";ctx.fill();
        ctx.beginPath();ctx.arc(x,y,active?4.5:3,0,Math.PI*2);ctx.fillStyle=active?"#ecfeff":color;ctx.fill();
        if((view==="globe"||width<560)&&!active&&!["istanbul","tashkent"].includes(asset.id))continue;
        ctx.font=active?"600 12px system-ui":"500 10px system-ui";
        const w=ctx.measureText(asset.name).width,labelX=Math.max(w/2+4,Math.min(x,width-w/2-4));
        let ty=y-11;if(placed.some(o=>Math.abs(o.y-ty)<14&&Math.abs(o.x-labelX)<(o.width+w)/2+8))ty=y+19;
        placed.push({x:labelX,y:ty,width:w});ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#06101be0";ctx.strokeText(asset.name,labelX,ty);ctx.fillStyle="#e3f8fb";ctx.fillText(asset.name,labelX,ty);
      }
      canvas.dataset.visibleAssets=String(assets.length);canvas.dataset.country=countryId??"";canvas.dataset.overlay=overlay;
      const vignette=ctx.createRadialGradient(width*.5,height*.5,Math.min(width,height)*.23,width*.5,height*.5,Math.max(width,height)*.67);
      vignette.addColorStop(0,"#00000000");vignette.addColorStop(1,"#030a1355");ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
    }
    let frame=0;const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});};
    const observer=new ResizeObserver(schedule);observer.observe(canvas);schedule();return()=>{observer.disconnect();if(frame)cancelAnimationFrame(frame);};
  },[assets,boundaries,view,zoom,selected,resetKey,countryId,overlay,networkSegments]);
  return <canvas ref={canvasRef} className={`map-canvas ${picking?"waypoint-picking":""}`} data-picking={picking?"true":"false"} role="img" aria-label="Cartographic preview of the Trans-Caspian region. Green corridors are documented operational; blue dashed corridors are documented planned; amber is hypothetical and violet is unverified. Cyan overlay is a schematic graph path. Energy locations are schematic. Select features from the searchable catalog." onClick={event=>{const bounds=event.currentTarget.getBoundingClientRect();const x=event.clientX-bounds.left,y=event.clientY-bounds.top;if(picking){const position=inverseRef.current?.(x,y);if(position&&Math.abs(position[1])<=90&&Math.abs(position[0])<=180)onWaypoint(position);return;}if(countryId){const position=inverseRef.current?.(x,y);const id=position?countryAt(position):null;if(id)onCountry(id);return;}const point=pointsRef.current.find(p=>Math.hypot(p.x-x,p.y-y)<14);if(point){onSelect(point.asset);return;}const ctx=event.currentTarget.getContext("2d");if(!ctx)return;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.lineWidth=12;ctx.setLineDash([]);const line=linesRef.current.find(item=>ctx.isPointInStroke(item.path,x,y));ctx.restore();if(line)onSelect(line.asset);}}/>;
}
