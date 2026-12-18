import {parseGeoJson,type Asset,type StatusFilter} from "./assets";
import {corridorLimits,validateCorridor,type Corridor,type CorridorDraft} from "./corridors";
import {demoSchedules,validateSchedule,yearBounds,type Schedule,type TemporalMode} from "./temporal";
import {MODEL_VERSION,runSimulation,validateSimulationInput,defaultDraft,exampleSource,parseSimulationDraft,type SimulationInput} from "./simulation";
import {captureScenario,compareScenarios,presetScenario,SENSITIVITY_PERCENTS,MAX_ALTERNATIVES,type SensitivityPercent} from "./comparison";
import {defaultLayers,scenarioBounds,hubs,type LayerSettings,type ScenarioInput} from "./scenario";
import type {CommodityFilter,EnergyStatusFilter} from "./energy";
import type {TransportModeFilter,TransportLifecycleFilter} from "./transport";
import type {CountryOverlay} from "./countries";
import type {NetworkEvidence,NetworkScope} from "./network";

export const WORKSPACE_VERSION=1 as const;
export const MAX_WORKSPACE_BYTES=524288;
export type StoredScenario={id:string;name:string;inputs:SimulationInput};
export type SavedAnalysis={modelVersion:typeof MODEL_VERSION;lastRun:SimulationInput;baseline:StoredScenario;alternatives:StoredScenario[];percent:SensitivityPercent};
export type WorkspaceSettings={
  layers:LayerSettings;status:StatusFilter;commodity:CommodityFilter;energyLifecycle:EnergyStatusFilter;
  transportEnabled:boolean;transportMode:TransportModeFilter;transportLifecycle:TransportLifecycleFilter;
  temporalMode:TemporalMode;year:number;view:"globe"|"region";selectedId:string;countryId:string;countryMode:boolean;overlay:CountryOverlay;
  networkScope:NetworkScope;networkEvidence:NetworkEvidence;networkOrigin:string;networkDestination:string;networkOmission:string;networkHighlight:boolean;
  model:ScenarioInput;
};
export type WorkspaceSnapshot={schemaVersion:typeof WORKSPACE_VERSION;corridors:Corridor[];imports:Asset[];schedules:Record<string,Schedule>;settings:WorkspaceSettings;analysis:SavedAnalysis};
export type WorkspaceSummary={id:string;name:string;revision:number;createdAt:string;updatedAt:string};
export type WorkspaceRecord=WorkspaceSummary&{snapshot:WorkspaceSnapshot};
export function initialAnalysis():SavedAnalysis{
  const lastRun=parseSimulationDraft(defaultDraft,exampleSource,"Mt/year"),base=captureScenario("baseline","Example baseline",runSimulation(lastRun));
  const alternatives=[presetScenario(base,"optimistic",20,"alternative-1"),presetScenario(base,"pessimistic",20,"alternative-2")].map(s=>({id:s.id,name:s.name,inputs:s.result.inputs}));
  return {modelVersion:MODEL_VERSION,lastRun,baseline:{id:base.id,name:base.name,inputs:base.result.inputs},alternatives,percent:20};
}
export function initialWorkspace():WorkspaceSnapshot{
  return {schemaVersion:1,corridors:[],imports:[],schedules:{},settings:{layers:{...defaultLayers},status:"all",commodity:"all",energyLifecycle:"all",transportEnabled:false,transportMode:"all",transportLifecycle:"all",temporalMode:"catalog",year:2035,view:"globe",selectedId:"baku",countryId:"792",countryMode:false,overlay:"none",networkScope:"transport",networkEvidence:"hypothetical",networkOrigin:hubs[0].coordinates.join(","),networkDestination:hubs.at(-1)!.coordinates.join(","),networkOmission:"",networkHighlight:false,model:{capacity:20,utilization:75}},analysis:initialAnalysis()};
}
function object(value:unknown,label:string):Record<string,unknown>{if(!value||typeof value!=="object"||Array.isArray(value))throw new Error(label+" must be an object.");return value as Record<string,unknown>;}
function text(value:unknown,label:string,max:number,empty=false):string{if(typeof value!=="string"||value.length>max||(!empty&&!value.trim())||/[\u0000-\u001f\u007f]/.test(value))throw new Error("Invalid "+label+".");return value;}
function bool(value:unknown):boolean{if(typeof value!=="boolean")throw new Error("Invalid boolean setting.");return value;}
function pick<T extends string>(value:unknown,choices:readonly T[]):T{if(typeof value!=="string"||!choices.includes(value as T))throw new Error("Invalid workspace setting.");return value as T;}
function number(value:unknown,min:number,max:number):number{if(typeof value!=="number"||!Number.isFinite(value)||value<min||value>max)throw new Error("Invalid numeric setting.");return value;}
export function workspaceName(value:unknown):string{return text(value,"workspace name",80).trim();}
function array(value:unknown,max:number,label:string):unknown[]{if(!Array.isArray(value)||value.length>max)throw new Error("Invalid "+label+" collection.");return value;}
function vertex(value:unknown):[number,number]{if(!Array.isArray(value)||value.length!==2)throw new Error("Invalid waypoint.");return [number(value[0],-180,180),number(value[1],-90,90)];}
function canonicalCorridor(value:unknown):Corridor{
  const c=object(value,"Corridor"),id=text(c.id,"corridor ID",60);
  if(!/^scenario-corridor-[1-9][0-9]{0,8}$/.test(id))throw new Error("Invalid corridor ID.");
  const assumptions=c.assumptions===null?null:object(c.assumptions,"Assumptions");
  const draft:CorridorDraft={name:text(c.name,"corridor name",80),category:pick(c.category,["rail","maritime","energy"]),notes:typeof c.notes==="string"?c.notes:(()=>{throw new Error("Invalid corridor notes.");})(),waypoints:array(c.waypoints,corridorLimits.waypoints,"waypoint").map(v=>{const [x,y]=vertex(v);return {longitude:String(x),latitude:String(y)};}),capacity:assumptions?String(number(assumptions.capacity,0,1000)):"",utilization:assumptions?String(number(assumptions.utilization,0,100)):"",capacityUnit:assumptions?pick(assumptions.unit,["Mt/year","bcm/year"]):"Mt/year"};
  return validateCorridor(draft,id);
}
function canonicalImports(value:unknown):Asset[]{
  const imports=array(value,100,"import");if(!imports.length)return [];
  const features=imports.map(raw=>{
    const a=object(raw,"Imported asset"),id=text(a.id,"import ID",88),source=object(a.source,"Import source");
    if(!id.startsWith("import-")||source.kind!=="import"||!["hypothetical","unverified"].includes(String(a.status)))throw new Error("Only unverified or hypothetical imported assets may be stored.");
    const status=pick(a.declaredStatus,["existing","proposed","hypothetical","unverified"]);
    if((status==="hypothetical")!==(a.status==="hypothetical"))throw new Error("Import provenance mismatch.");
    return {type:"Feature",id:id.slice(7),geometry:a.geometry,properties:{name:a.name,category:a.category,status,country:a.country,source:source.label,sourceUrl:source.url}};
  });
  return parseGeoJson(JSON.stringify({type:"FeatureCollection",features}));
}
function canonicalAnalysis(value:unknown):SavedAnalysis{
  const a=object(value,"Analysis");if(a.modelVersion!==MODEL_VERSION)throw new Error("Unsupported economic model version.");
  const canonical=(raw:unknown)=>{const r=object(raw,"Scenario"),inputs=validateSimulationInput(r.inputs as SimulationInput);return captureScenario(text(r.id,"scenario ID",80),text(r.name,"scenario name",60),runSimulation(inputs));};
  const baseline=canonical(a.baseline),alternatives=array(a.alternatives,MAX_ALTERNATIVES,"scenario").map(canonical);
  const percent=a.percent as SensitivityPercent;if(!SENSITIVITY_PERCENTS.includes(percent))throw new Error("Invalid sensitivity range.");
  compareScenarios(baseline,alternatives,percent);
  const toStored=(s:typeof baseline)=>({id:s.id,name:s.name,inputs:s.result.inputs});
  return {modelVersion:MODEL_VERSION,lastRun:validateSimulationInput(a.lastRun as SimulationInput),baseline:toStored(baseline),alternatives:alternatives.map(toStored),percent};
}
/** Rebuild canonical trusted state; no derived economics, database owner, or render artifacts accepted. */
export function validateWorkspace(value:unknown):WorkspaceSnapshot{
  const w=object(value,"Workspace");if(w.schemaVersion!==WORKSPACE_VERSION)throw new Error("Unsupported workspace schema.");
  const corridors=array(w.corridors,corridorLimits.corridors,"corridor").map(canonicalCorridor),ids=new Set(corridors.map(c=>c.id));
  if(ids.size!==corridors.length)throw new Error("Duplicate corridor ID.");
  const imports=canonicalImports(w.imports);
  const schedules:Record<string,Schedule>={};
  const rawSchedules=object(w.schedules,"Schedules");
  for(const [id,raw] of Object.entries(rawSchedules)){if(!ids.has(id))throw new Error("Schedule references an unknown corridor.");const v=object(raw,"Schedule");schedules[id]=validateSchedule({planned:v.planned as number,construction:v.construction as number,operation:v.operation as number});}
  const s=object(w.settings,"Settings"),layer=object(s.layers,"Layers"),model=object(s.model,"Model");
  const temporalMode=pick(s.temporalMode,["catalog","evidence","scenario"]),bounds=yearBounds(temporalMode),year=number(s.year,bounds.min,bounds.max);
  if(!Number.isInteger(year))throw new Error("Year must be whole.");
  const settings:WorkspaceSettings={layers:{energy:bool(layer.energy),rail:bool(layer.rail),maritime:bool(layer.maritime),ports:bool(layer.ports),boundaries:bool(layer.boundaries)},
    status:pick(s.status,["all","reference","hypothetical","unverified","sourced"]),commodity:pick(s.commodity,["all","gas","oil","mixed","unspecified"]),
    energyLifecycle:pick(s.energyLifecycle,["all","documented-operating","documented-proposed","hypothetical","unverified"]),
    transportEnabled:bool(s.transportEnabled),transportMode:pick(s.transportMode,["all","rail","ferry","port"]),transportLifecycle:pick(s.transportLifecycle,["all","existing","proposed"]),
    temporalMode,year,view:pick(s.view,["globe","region"]),selectedId:text(s.selectedId,"selected asset",100),countryId:text(s.countryId,"country ID",12),countryMode:bool(s.countryMode),overlay:pick(s.overlay,["none","gdp","population","gdpPerCapita","area"]),
    networkScope:pick(s.networkScope,["transport","rail","maritime","energy"]),networkEvidence:pick(s.networkEvidence,["hypothetical","mixed"]),networkOrigin:text(s.networkOrigin,"origin",100,true),networkDestination:text(s.networkDestination,"destination",100,true),networkOmission:text(s.networkOmission,"omission",100,true),networkHighlight:bool(s.networkHighlight),
    model:{capacity:number(model.capacity,scenarioBounds.capacity.min,scenarioBounds.capacity.max),utilization:number(model.utilization,0,100)}};
  return {schemaVersion:WORKSPACE_VERSION,corridors,imports,schedules,settings,analysis:canonicalAnalysis(w.analysis)};
}
export function restoredSchedules(snapshot:WorkspaceSnapshot){return {...demoSchedules,...snapshot.schedules};}
