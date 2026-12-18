import { distanceKm,EARTH_RADIUS_KM,type Asset } from "./assets";
import type { Coordinates } from "./scenario";

export const corridorLimits={corridors:20,waypoints:32,name:80,notes:300,capacity:1000} as const;
export type CorridorCategory="rail"|"maritime"|"energy";
export type CapacityUnit="Mt/year"|"bcm/year";
export type WaypointDraft={longitude:string;latitude:string};
export type CorridorDraft={name:string;category:CorridorCategory;waypoints:WaypointDraft[];capacity:string;capacityUnit:CapacityUnit;utilization:string;notes:string};
export type Corridor={id:string;name:string;category:CorridorCategory;waypoints:Coordinates[];assumptions:{capacity:number;unit:CapacityUnit;utilization:number}|null;notes:string};
export const corridorCategories:Record<CorridorCategory,string>={rail:"Rail",maritime:"Maritime",energy:"Energy"};
export const emptyCorridor=():CorridorDraft=>({name:"",category:"rail",waypoints:[],capacity:"",capacityUnit:"Mt/year",utilization:"",notes:""});
export const waypointDraft=(point:Coordinates):WaypointDraft=>({longitude:point[0].toFixed(4),latitude:point[1].toFixed(4)});
export function toDraft(c:Corridor):CorridorDraft{
  return {name:c.name,category:c.category,waypoints:c.waypoints.map(([longitude,latitude])=>({longitude:String(longitude),latitude:String(latitude)})),capacity:c.assumptions?String(c.assumptions.capacity):"",capacityUnit:c.assumptions?.unit??"Mt/year",utilization:c.assumptions?String(c.assumptions.utilization):"",notes:c.notes};
}
function numeric(value:string,min:number,max:number,label:string):number{
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim()))throw new Error(label+" must be a number.");
  const n=Number(value);if(!Number.isFinite(n)||n<min||n>max)throw new Error(label+" must be between "+min+" and "+max+".");
  return n;
}
export function parseWaypoint(point:WaypointDraft):Coordinates{
  return [numeric(point.longitude,-180,180,"Longitude"),numeric(point.latitude,-90,90,"Latitude")];
}
export function validateWaypoints(points:WaypointDraft[]):Coordinates[]{
  if(points.length<2||points.length>corridorLimits.waypoints)throw new Error("Add 2–32 waypoints.");
  const coordinates=points.map(parseWaypoint);
  for(let i=1;i<coordinates.length;i++){
    const distance=distanceKm(coordinates[i-1],coordinates[i]);
    if(distance<.001)throw new Error("Consecutive waypoints must be distinct.");
    if(Math.PI*EARTH_RADIUS_KM-distance<.001)throw new Error("Antipodal consecutive points need an intermediate waypoint.");
  }
  return coordinates;
}
export function validateCorridor(draft:CorridorDraft,id:string):Corridor{
  const name=draft.name.trim(),notes=draft.notes.trim();
  if(!name||name.length>corridorLimits.name||/[\u0000-\u001f\u007f]/.test(name))throw new Error("Enter a plain-text corridor name (1–80 characters).");
  if(notes.length>corridorLimits.notes||/[\u0000-\u0008\u000b-\u001f\u007f]/.test(notes))throw new Error("Notes must be plain text (max 300 characters).");
  if(!Object.hasOwn(corridorCategories,draft.category))throw new Error("Choose a valid infrastructure type.");
  if(draft.capacityUnit!=="Mt/year"&&draft.capacityUnit!=="bcm/year")throw new Error("Choose a valid capacity unit.");
  if(draft.category!=="energy"&&draft.capacityUnit!=="Mt/year")throw new Error("Rail and maritime use mass capacity (Mt/year).");
  const waypoints=validateWaypoints(draft.waypoints);
  let assumptions:Corridor["assumptions"]=null;
  if(draft.capacity.trim()||draft.utilization.trim()){
    assumptions={capacity:numeric(draft.capacity,0,corridorLimits.capacity,"Assumed capacity"),unit:draft.capacityUnit,utilization:numeric(draft.utilization,0,100,"Assumed utilization")};
  }
  return {id,name,category:draft.category,waypoints,assumptions,notes};
}
export function corridorAsset(corridor:Corridor):Asset{
  return {id:corridor.id,name:corridor.name,category:corridor.category,geometry:{type:"LineString",coordinates:corridor.waypoints},status:"hypothetical",declaredStatus:"hypothetical",country:null,source:{kind:"scenario",label:"User-created hypothetical corridor (session only)",url:null}};
}
/** Preview geometry has a separate ID namespace and is never added to the persistent catalog. */
export function corridorPreview(draft:CorridorDraft|null):Asset[]{
  if(!draft)return [];
  const base={category:draft.category,status:"hypothetical",declaredStatus:"hypothetical",country:null,source:{kind:"scenario",label:"Unsaved corridor draft",url:null}} as const;
  const points:Asset[]=draft.waypoints.flatMap((point,index)=>{try{return [{...base,id:"draft-waypoint-"+index,name:"Draft waypoint "+(index+1),geometry:{type:"Point",coordinates:parseWaypoint(point)}}];}catch{return [];}});
  try{return [...points,{...base,id:"draft-corridor",name:"Unsaved corridor",geometry:{type:"LineString",coordinates:validateWaypoints(draft.waypoints)}}];}catch{return points;}
}
export function corridorLength(points:readonly Coordinates[]):number{
  return points.slice(1).reduce((sum,point,index)=>sum+distanceKm(points[index],point),0);
}
