"use client";
import { useEffect, useRef } from "react";
import { geoGraticule10, geoPath, geoMercator, geoOrthographic, geoDistance } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { Feature, Geometry, GeoJsonProperties, LineString } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";
import worldData from "world-atlas/countries-110m.json";
import { hubs, illustrativeRoutes, type Coordinates, type Hub, type LayerSettings } from "@/src/domain/scenario";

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
type MapProps = { layers: LayerSettings; view: "region" | "globe"; zoom: number; selected: string; onSelect: (hub: Hub) => void };
export function MapPreview({ layers, view, zoom, selected, onSelect }: MapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<{hub: Hub; x: number; y: number}[]>([]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    function draw() {
      if (!canvas || !ctx) return;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width*dpr; canvas.height = height*dpr;
      ctx.scale(dpr,dpr);
      const center: Coordinates = [48,41];
      const projection = view === "region"
        ? geoMercator().center(center).translate([width*.5,height*.51]).scale(Math.min(width/1.03,height/.58)*zoom)
        : geoOrthographic().rotate([-center[0],-center[1]]).translate([width*.5,height*.5]).scale(Math.min(width,height)*.44*zoom).clipAngle(90);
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
      if(layers.boundaries) countries.forEach((country: Feature<Geometry,GeoJsonProperties>,i:number)=>trace(country,colors[i%colors.length]));
      if(layers.boundaries)trace(borders,undefined,"#73929a9c",.65);
      trace(grid,undefined,"#8ab5b516",.6);
      if(view==="region" && width>=560) {
        ctx.font="600 10px system-ui";ctx.textAlign="center";ctx.fillStyle="#b6ccd0a8";
        countryNames.forEach(({name,at})=>{const point=projection(at);if(point)ctx.fillText(name,point[0],point[1]);});
        ctx.fillStyle="#85cee2a0";ctx.font="italic 12px system-ui";
        for(const [name,at] of [["Black Sea",[34,43.5]],["Caspian Sea",[51,43.3]]] as [string,Coordinates][]) {const p=projection(at);if(p)ctx.fillText(name,p[0],p[1]);}
      }
      for(const route of illustrativeRoutes) {
        if(!layers[route.layer])continue;
        const coordinates=route.hubIds.map(id=>hubs.find(h=>h.id===id)!.coordinates);
        const line:LineString={type:"LineString",coordinates};
        ctx.setLineDash(route.layer==="energy"?[2,5]:route.layer==="maritime"?[3,6]:[8,5]);ctx.lineCap="round";
        ctx.shadowBlur=10;ctx.shadowColor="#fbbf24";
        trace(line,undefined,route.layer==="energy"?"#f8a87a":"#fbbf24",route.layer==="energy"?2:2.5);
        ctx.shadowBlur=0;ctx.setLineDash([]);
      }
      pointsRef.current=[];
      if(layers.ports){
        const placed: { x:number; y:number; width:number }[]=[];
        for(const hub of hubs){
          const p=projection(hub.coordinates);if(!p||!visible(hub.coordinates))continue;
          const [x,y]=p;if(x<6||x>width-6||y<6||y>height-6)continue;
          pointsRef.current.push({hub,x,y});
          ctx.beginPath();ctx.arc(x,y,hub.id===selected?10:7,0,Math.PI*2);ctx.fillStyle="#22d3ee2b";ctx.fill();
          ctx.beginPath();ctx.arc(x,y,hub.id===selected?4.5:3,0,Math.PI*2);ctx.fillStyle=hub.id===selected?"#ecfeff":"#67e8f9";ctx.fill();
          if((view==="globe" || width<560) && hub.id!==selected && !["istanbul","tashkent"].includes(hub.id))continue;
          ctx.font=hub.id===selected?"600 12px system-ui":"500 10px system-ui";
          const w=ctx.measureText(hub.name).width;
          const labelX=Math.max(w/2+4,Math.min(x,width-w/2-4));
          let ty=y-11;
          if(placed.some(o=>Math.abs(o.y-ty)<14&&Math.abs(o.x-labelX)<(o.width+w)/2+8))ty=y+19;
          placed.push({x:labelX,y:ty,width:w});
          ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#06101be0";ctx.strokeText(hub.name,labelX,ty);ctx.fillStyle="#e3f8fb";ctx.fillText(hub.name,labelX,ty);
        }
      }
      const vignette=ctx.createRadialGradient(width*.5,height*.5,Math.min(width,height)*.23,width*.5,height*.5,Math.max(width,height)*.67);
      vignette.addColorStop(0,"#00000000");vignette.addColorStop(1,"#030a1355");ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
    }
    const observer=new ResizeObserver(draw);observer.observe(canvas);draw();return()=>observer.disconnect();
  },[layers,view,zoom,selected]);
  return <canvas ref={canvasRef} className="map-canvas" role="img" aria-label="Cartographic preview of the Trans-Caspian region. Dashed amber links represent hypothetical connections, not confirmed infrastructure. Select hubs from the searchable list or scenario panel." onClick={event=>{const bounds=event.currentTarget.getBoundingClientRect();const x=event.clientX-bounds.left,y=event.clientY-bounds.top;const point=pointsRef.current.find(p=>Math.hypot(p.x-x,p.y-y)<14);if(point)onSelect(point.hub);}}/>;
}
