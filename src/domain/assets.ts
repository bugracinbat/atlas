import { geoDistance, geoInterpolate } from "d3-geo";
import type { TransportFacts } from "./transport";
import type { EnergyFacts } from "./energy";
import { hubs, illustrativeRoutes, type Coordinates, type LayerSettings } from "./scenario";

export const assetCategories = ["energy","rail","maritime","ports"] as const;
export type AssetCategory = (typeof assetCategories)[number];
export const declaredStatuses = ["existing","proposed","hypothetical","unverified"] as const;
export type DeclaredStatus = (typeof declaredStatuses)[number];
/** Imported assertions are never equivalent to independent verification. */
export type EvidenceStatus = "reference"|"hypothetical"|"unverified"|"sourced";
export type AssetGeometry = {type:"Point";coordinates:Coordinates}|{type:"LineString";coordinates:Coordinates[]};
export type Asset = {
  id:string;name:string;category:AssetCategory;geometry:AssetGeometry;status:EvidenceStatus;
  declaredStatus:DeclaredStatus|null;country:string|null;
  source:{kind:"built-in"|"import"|"curated"|"scenario";label:string;url:string|null};
  energy?:EnergyFacts;
  transport?:TransportFacts;
};
export type StatusFilter="all"|EvidenceStatus;
export const evidenceLabels:Record<EvidenceStatus,string>={reference:"Reference point",hypothetical:"Hypothetical",unverified:"Unverified",sourced:"Documented"};
export const categoryLabels:Record<AssetCategory,string>={energy:"Energy",rail:"Rail",maritime:"Maritime",ports:"Ports & hubs"};
export const evidenceColors:Record<EvidenceStatus,string>={reference:"#67e8f9",hypothetical:"#fbbf24",unverified:"#c4a5fd",sourced:"#55e0ad"};
export const mapStyles={reference:{color:evidenceColors.reference,dash:[8,5]},hypothetical:{color:evidenceColors.hypothetical,dash:[8,5]},unverified:{color:evidenceColors.unverified,dash:[3,6]},sourced:{color:evidenceColors.sourced,dash:[]},proposed:{color:"#6da9ff",dash:[10,5]}} as const;
export type MapStyleKey=keyof typeof mapStyles;
export function assetStyleKey(asset:Asset):MapStyleKey{return asset.status==="sourced"&&(asset.energy?.reportedLifecycle==="proposed"||asset.transport?.reportedLifecycle==="proposed")?"proposed":asset.status;}
export const IMPORT_LIMITS={bytes:262144,features:100,positions:2000} as const;
export const EARTH_RADIUS_KM=6371.0088;

export const builtInAssets:Asset[]=[
  ...hubs.map((hub):Asset=>({id:hub.id,name:hub.name,category:"ports",geometry:{type:"Point",coordinates:hub.coordinates},status:"reference",declaredStatus:null,country:hub.country,source:{kind:"built-in",label:"ATLAS approximate city reference coordinates",url:null}})),
  ...illustrativeRoutes.map((route,index):Asset=>{
    const stops=route.hubIds.map(id=>hubs.find(h=>h.id===id)!);
    return {id:`atlas-route-${index+1}`,name:`${stops[0].name} – ${stops.at(-1)!.name}`,category:route.layer,geometry:{type:"LineString",coordinates:stops.map(h=>h.coordinates)},status:"hypothetical",declaredStatus:"hypothetical",country:null,source:{kind:"built-in",label:"ATLAS illustrative corridor geometry; not an actual infrastructure alignment",url:null}};
  }),
];
export function filterAssets(assets:readonly Asset[],query:string){
  const value=query.trim().toLocaleLowerCase("en");
  return assets.filter(asset=>[asset.name,asset.country,categoryLabels[asset.category],evidenceLabels[asset.status],asset.source.label,asset.energy?.commodity,asset.energy?.direction,asset.transport?.mode,asset.transport?.corridor].filter(Boolean).join(" ").toLocaleLowerCase("en").includes(value));
}
export function visibleAssets(assets:readonly Asset[],layers:LayerSettings,status:StatusFilter){
  return assets.filter(asset=>layers[asset.category]&&(status==="all"||asset.status===status));
}
export function distanceKm(from:Coordinates,to:Coordinates){return geoDistance(from,to)*EARTH_RADIUS_KM;}
export function assetLengthKm(asset:Asset):number|null{
  if(asset.geometry.type==="Point")return null;
  return asset.geometry.coordinates.slice(1).reduce((sum,point,i)=>sum+distanceKm(asset.geometry.coordinates[i] as Coordinates,point),0);
}
export function assetAnchor(asset:Asset):Coordinates{
  if(asset.geometry.type==="Point")return asset.geometry.coordinates;
  const points=asset.geometry.coordinates;let remaining=assetLengthKm(asset)!/2;
  for(let i=1;i<points.length;i++){
    const length=distanceKm(points[i-1],points[i]);
    if(remaining<=length)return geoInterpolate(points[i-1],points[i])(length===0?0:remaining/length);
    remaining-=length;
  }
  return points[points.length-1];
}
function record(value:unknown):value is Record<string,unknown>{return typeof value==="object"&&value!==null&&!Array.isArray(value);}
function member<T extends string>(value:unknown,allowed:readonly T[]):value is T{return typeof value==="string"&&allowed.includes(value as T);}
function stringField(value:unknown,label:string,max:number,required=false):string|null{
  if(value===undefined||value===null||value===""){if(required)throw new Error(`${label} is required.`);return null;}
  if(typeof value!=="string"||value.trim().length>max||/[\u0000-\u001f\u007f]/.test(value))throw new Error(`${label} must be plain text (max ${max} characters).`);
  const result=value.trim();if(required&&!result)throw new Error(`${label} is required.`);return result||null;
}
function position(value:unknown,label:string):Coordinates{
  if(!Array.isArray(value)||value.length!==2||typeof value[0]!=="number"||typeof value[1]!=="number"||!Number.isFinite(value[0])||!Number.isFinite(value[1])||Math.abs(value[0])>180||Math.abs(value[1])>90)throw new Error(`${label}: expected [longitude, latitude] in WGS84.`);
  return [value[0],value[1]];
}
function sourceUrl(value:unknown):string|null{
  const text=stringField(value,"sourceUrl",500);if(!text)return null;
  let url:URL;try{url=new URL(text);}catch{throw new Error("sourceUrl must be an absolute HTTPS or HTTP URL.");}
  if(!["https:","http:"].includes(url.protocol)||url.username||url.password)throw new Error("sourceUrl must be an absolute HTTPS or HTTP URL without credentials.");
  return url.href;
}
/** Atomic, bounded parser. Unknown properties are ignored; no network requests. */
export function parseGeoJson(text:string):Asset[]{
  if(new TextEncoder().encode(text).length>IMPORT_LIMITS.bytes)throw new Error("File exceeds the 256 KiB import limit.");
  let root:unknown;try{root=JSON.parse(text);}catch{throw new Error("Invalid JSON document.");}
  if(!record(root)||root.type!=="FeatureCollection"||!Array.isArray(root.features))throw new Error("Expected a GeoJSON FeatureCollection.");
  if("crs" in root)throw new Error("Custom coordinate reference systems are unsupported; use WGS84.");
  if(root.features.length<1||root.features.length>IMPORT_LIMITS.features)throw new Error("A collection must contain 1–100 features.");
  let totalPositions=0;const ids=new Set<string>();
  return root.features.map((raw:unknown,index:number):Asset=>{
    const label=`Feature ${index+1}`;
    try{
      if(!record(raw)||raw.type!=="Feature"||!record(raw.geometry)||!record(raw.properties))throw new Error("Expected a Feature with geometry and properties.");
      const properties=raw.properties;
      const idValue=raw.id??index+1;
      if((typeof idValue!=="number"&&!/^[A-Za-z0-9_.-]{1,80}$/.test(typeof idValue==="string"?idValue:""))||(typeof idValue==="number"&&!Number.isSafeInteger(idValue)))throw new Error("id must be a safe integer or short identifier.");
      const id=`import-${idValue}`;if(ids.has(id))throw new Error("Duplicate feature id.");ids.add(id);
      const name=stringField(properties.name,"name",100,true)!;
      if(!member(properties.category,assetCategories))throw new Error("category must be energy, rail, maritime or ports.");
      const declared=properties.status??"unverified";if(!member(declared,declaredStatuses))throw new Error("status must be existing, proposed, hypothetical or unverified.");
      const country=stringField(properties.country,"country",100);
      const sourceLabel=stringField(properties.source,"source",200)??"User-imported GeoJSON (source not supplied)";
      const url=sourceUrl(properties.sourceUrl);
      let geometry:AssetGeometry;
      if(raw.geometry.type==="Point"){geometry={type:"Point",coordinates:position(raw.geometry.coordinates,"Point")};totalPositions++;}
      else if(raw.geometry.type==="LineString"){
        if(!Array.isArray(raw.geometry.coordinates)||raw.geometry.coordinates.length<2||raw.geometry.coordinates.length>IMPORT_LIMITS.positions)throw new Error("LineString must contain 2–2,000 positions.");
        const coordinates=raw.geometry.coordinates.map((p,i)=>position(p,`Position ${i+1}`));
        if(coordinates.every(point=>point[0]===coordinates[0][0]&&point[1]===coordinates[0][1]))throw new Error("LineString must contain distinct positions.");
        geometry={type:"LineString",coordinates};totalPositions+=coordinates.length;
      }else throw new Error("Only Point and LineString geometries are supported.");
      if(totalPositions>IMPORT_LIMITS.positions)throw new Error("Collection exceeds 2,000 total positions.");
      return {id,name,category:properties.category,geometry,status:declared==="hypothetical"?"hypothetical":"unverified",declaredStatus:declared,country,source:{kind:"import",label:sourceLabel,url}};
    }catch(error){throw new Error(`${label}: ${error instanceof Error?error.message:"Invalid feature."}`);}
  });
}
