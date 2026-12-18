import type { Asset } from "./assets";

export const TEMPORAL_VERSION="atlas-temporal/1.0.0" as const;
export const EVIDENCE_YEAR=2026;
export const MIN_YEAR=2000;
export const MAX_YEAR=2040;
export type TemporalMode="catalog"|"evidence"|"scenario";
export type Schedule=Readonly<{planned:number;construction:number;operation:number}>;
export type Schedules=Readonly<Record<string,Schedule>>;
export type TemporalStage="reference"|"reported-operational"|"reported-project"|"not-yet-documented"|"baseline-operational"|"baseline-project"|"hypothetical-scheduled"|"hypothetical-planned"|"hypothetical-construction"|"hypothetical-operation"|"not-yet-scheduled"|"undated";
export type TemporalState={stage:TemporalStage;eligible:boolean;year:number|null;description:string};

// These are dated observations from the existing curated catalog, NOT opening dates.
// No dates are inferred from geometry, imported assertions, capacities or retrieval dates.
export const observationYears:Readonly<Record<string,number>>=Object.freeze({
  "energy-scp":2026,"energy-tanap":2023,"energy-tap":2026,"energy-btc":2026,
  "energy-central-abc":2025,"energy-central-d":2025,"energy-ceyhan":2026,
  "transport-btk":2024,"transport-kazakh-rail":2023,"transport-cku":2026,
  "transport-alat-kuryk":2026,"transport-alat-turkmenbashi":2026,"transport-baku-port":2023,"transport-aktau-port":2023,
});
// Fictional illustrative schedules authored for the demonstration; not sourced dates.
export const demoSchedules:Schedules=Object.freeze({
  "atlas-route-1":{planned:2026,construction:2028,operation:2032},
  "atlas-route-2":{planned:2027,construction:2030,operation:2034},
  "atlas-route-3":{planned:2028,construction:2031,operation:2036},
  "atlas-route-4":{planned:2029,construction:2032,operation:2037},
  "atlas-route-5":{planned:2030,construction:2034,operation:2039},
});
export function yearBounds(mode:TemporalMode){return {min:mode==="scenario"?EVIDENCE_YEAR:MIN_YEAR,max:mode==="evidence"?EVIDENCE_YEAR:MAX_YEAR};}
export function clampYear(year:number,mode:TemporalMode){const {min,max}=yearBounds(mode);return Number.isFinite(year)?Math.max(min,Math.min(max,Math.round(year))):min;}
export function validateSchedule(input:Schedule):Schedule{
  const {planned,construction,operation}=input;
  if(![planned,construction,operation].every(year=>Number.isInteger(year)&&year>=EVIDENCE_YEAR&&year<=MAX_YEAR))throw new Error("Enter whole years between 2026 and 2040.");
  if(!(planned<construction&&construction<operation))throw new Error("Planning, construction and operation must be strictly ordered.");
  return {planned,construction,operation};
}
export const stageLabels:Record<TemporalStage,string>={
  reference:"Undated reference point","reported-operational":"Reported operational","reported-project":"Reported project","not-yet-documented":"Not yet documented",
  "baseline-operational":"Baseline: reported operational","baseline-project":"Baseline: reported project",
  "hypothetical-scheduled":"Hypothetical schedule (not evidence)","hypothetical-planned":"Hypothetical planning","hypothetical-construction":"Hypothetical construction","hypothetical-operation":"Hypothetical operation",
  "not-yet-scheduled":"Before hypothetical planning",undated:"No dated evidence or schedule",
};
export function temporalState(asset:Asset,mode:TemporalMode,year:number,schedules:Schedules=demoSchedules):TemporalState{
  const at=clampYear(year,mode);
  if(asset.status==="reference")return {stage:"reference",eligible:true,year:null,description:"Geographic reference only; no infrastructure date or historical boundary claim."};
  const observation=asset.status==="sourced"&&asset.source.kind==="curated"&&Object.hasOwn(observationYears,asset.id)?observationYears[asset.id]:undefined;
  if(observation!==undefined){
    const project=(asset.energy?.reportedLifecycle??asset.transport?.reportedLifecycle)==="proposed";
    if(mode==="evidence"&&at<observation)return {stage:"not-yet-documented",eligible:false,year:observation,description:"This catalog observation is dated later; absence is not evidence of nonexistence."};
    return {stage:mode==="scenario"?(project?"baseline-project":"baseline-operational"):(project?"reported-project":"reported-operational"),eligible:true,year:observation,description:mode==="scenario"?"Frozen source observation from the 2026 catalog; no future operating status inferred.":"Dated source observation, not a commissioning date or historical inventory."};
  }
  const schedule=asset.status==="hypothetical"&&(asset.source.kind==="built-in"||asset.source.kind==="scenario")&&Object.hasOwn(schedules,asset.id)?schedules[asset.id]:undefined;
  if(schedule&&mode!=="scenario")return {stage:"hypothetical-scheduled",eligible:mode==="catalog",year:validateSchedule(schedule).planned,description:"Fictional dates are excluded from the evidence view."};
  if(schedule&&mode==="scenario"){
    const dates=validateSchedule(schedule);
    if(at<dates.planned)return {stage:"not-yet-scheduled",eligible:false,year:dates.planned,description:"Fictional planning begins in a later scenario year."};
    const [stage,start]:[TemporalStage,number]=at>=dates.operation?["hypothetical-operation",dates.operation]:at>=dates.construction?["hypothetical-construction",dates.construction]:["hypothetical-planned",dates.planned];
    return {stage,eligible:true,year:start,description:"Illustrative or user-authored schedule; never factual operating status."};
  }
  return {stage:"undated",eligible:mode==="catalog",year:null,description:"No dated evidence in this view. Imported assertions are never treated as verified dates."};
}
export function temporalAssets(assets:readonly Asset[],mode:TemporalMode,year:number,schedules:Schedules):Asset[]{
  return mode==="catalog"?[...assets]:assets.filter(asset=>temporalState(asset,mode,year,schedules).eligible);
}
export function nextYear(year:number,mode:TemporalMode){return Math.min(yearBounds(mode).max,clampYear(year,mode)+1);}
