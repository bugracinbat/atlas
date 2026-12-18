import {corridorLength,type CapacityUnit,type Corridor,type CorridorCategory} from "./corridors";

export const MODEL_VERSION="atlas-economics/1.0.0" as const;
export const SIMULATION_LIMITS={lengthKm:650000,capacity:1000,utilization:100,capexPerKm:1000,annualFixedOpex:100000,unitPrice:100000,discountRate:100,horizonYears:40} as const;
export type SimulationSource={kind:"example"|"corridor";id:string;name:string;category:CorridorCategory;lengthKm:number};
export type SimulationInput={
  source:SimulationSource;unit:CapacityUnit;capacity:number;utilization:number;
  capexPerKm:number;annualFixedOpex:number;serviceFee:number;variableOpex:number;discountRate:number;horizonYears:number;
};
export type SimulationDraft={capacity:string;utilization:string;capexPerKm:string;annualFixedOpex:string;serviceFee:string;variableOpex:string;discountRate:string;horizonYears:string};
export type AnnualCashFlow={year:number;netCashFlow:number;discountedCashFlow:number;cumulativeCashFlow:number};
export type SimulationResult={
  modelVersion:typeof MODEL_VERSION;inputs:SimulationInput;currency:"USD million";billingUnit:"tonne"|"thousand m³";
  annualThroughput:number;unusedCapacity:number;initialCapex:number;annualRevenue:number;annualVariableOpex:number;annualOperatingCost:number;annualOperatingCashFlow:number;
  netPresentValue:number;undiscountedPaybackYears:number|null;cashFlows:AnnualCashFlow[];
};
export const exampleSource:SimulationSource={kind:"example",id:"illustrative-example",name:"Illustrative 1,000 km rail corridor",category:"rail",lengthKm:1000};
export const defaultDraft:SimulationDraft={capacity:"10",utilization:"80",capexPerKm:"2",annualFixedOpex:"25",serviceFee:"40",variableOpex:"12",discountRate:"8",horizonYears:"20"};
export const billingUnit=(unit:CapacityUnit):SimulationResult["billingUnit"]=>unit==="bcm/year"?"thousand m³":"tonne";
export function sourceFromCorridor(corridor:Corridor):SimulationSource{
  return {kind:"corridor",id:corridor.id,name:corridor.name,category:corridor.category,lengthKm:corridorLength(corridor.waypoints)};
}
function bounded(value:number,min:number,max:number,label:string):number{
  if(typeof value!=="number"||!Number.isFinite(value)||value<min||value>max)throw new Error(`${label} must be between ${min} and ${max}.`);
  return value===0?0:value;
}
function parseNumber(value:string,label:string):number{
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim()))throw new Error(`${label} must be a number.`);
  return Number(value);
}
const fieldNames:Record<keyof SimulationDraft,string>={capacity:"Capacity",utilization:"Utilization",capexPerKm:"Capital cost per km",annualFixedOpex:"Annual fixed operating cost",serviceFee:"Service fee",variableOpex:"Variable operating cost",discountRate:"Discount rate",horizonYears:"Operating horizon"};
export function parseSimulationDraft(draft:SimulationDraft,source:SimulationSource,unit:CapacityUnit):SimulationInput{
  const fields=Object.fromEntries(Object.entries(fieldNames).map(([key,label])=>[key,parseNumber(draft[key as keyof SimulationDraft],label)])) as Record<keyof SimulationDraft,number>;
  return validateSimulationInput({source,unit,...fields});
}
export function validateSimulationInput(input:SimulationInput):SimulationInput{
  const {source,unit}=input;
  if(!source||!["example","corridor"].includes(source.kind)||!["rail","maritime","energy"].includes(source.category)||typeof source.id!=="string"||!source.id||source.id.length>100||typeof source.name!=="string"||!source.name.trim()||source.name.length>100)throw new Error("Select a valid simulation source.");
  if(unit!=="Mt/year"&&unit!=="bcm/year")throw new Error("Choose a supported capacity unit.");
  if(source.category!=="energy"&&unit!=="Mt/year")throw new Error("Rail and maritime use mass capacity (Mt/year).");
  const cap=SIMULATION_LIMITS;
  const horizonYears=bounded(input.horizonYears,1,cap.horizonYears,"Operating horizon");
  if(!Number.isInteger(horizonYears))throw new Error("Operating horizon must be a whole number of years.");
  // Construct canonical, detached input snapshots; never retain caller object references.
  return {source:{kind:source.kind,id:source.id,name:source.name,category:source.category,lengthKm:bounded(source.lengthKm,0,cap.lengthKm,"Schematic length")},unit,
    capacity:bounded(input.capacity,0,cap.capacity,"Capacity"),utilization:bounded(input.utilization,0,cap.utilization,"Utilization"),
    capexPerKm:bounded(input.capexPerKm,0,cap.capexPerKm,"Capital cost per km"),annualFixedOpex:bounded(input.annualFixedOpex,0,cap.annualFixedOpex,"Annual fixed operating cost"),
    serviceFee:bounded(input.serviceFee,0,cap.unitPrice,"Service fee"),variableOpex:bounded(input.variableOpex,0,cap.unitPrice,"Variable operating cost"),
    discountRate:bounded(input.discountRate,0,cap.discountRate,"Discount rate"),horizonYears};
}
/** Deterministic constant-price, constant-throughput cash flow. All money is USD million. */
export function runSimulation(raw:SimulationInput):SimulationResult{
  const inputs=validateSimulationInput(raw);
  const annualThroughput=inputs.capacity*inputs.utilization/100;
  // Mt = million tonnes; bcm = million thousand m³. Both yield USD million when multiplied by per-billing-unit USD.
  const annualRevenue=annualThroughput*inputs.serviceFee;
  const annualVariableOpex=annualThroughput*inputs.variableOpex;
  const annualOperatingCost=inputs.annualFixedOpex+annualVariableOpex;
  const annualOperatingCashFlow=annualRevenue-annualOperatingCost;
  const initialCapex=inputs.source.lengthKm*inputs.capexPerKm;
  let cumulative=-initialCapex,netPresentValue=-initialCapex;
  const cashFlows:AnnualCashFlow[]=[{year:0,netCashFlow:-initialCapex,discountedCashFlow:-initialCapex,cumulativeCashFlow:-initialCapex}];
  for(let year=1;year<=inputs.horizonYears;year++){
    const discountedCashFlow=annualOperatingCashFlow/(1+inputs.discountRate/100)**year;
    cumulative+=annualOperatingCashFlow;netPresentValue+=discountedCashFlow;
    cashFlows.push({year,netCashFlow:annualOperatingCashFlow,discountedCashFlow,cumulativeCashFlow:cumulative});
  }
  const payback=initialCapex===0?0:annualOperatingCashFlow>0?initialCapex/annualOperatingCashFlow:null;
  return {modelVersion:MODEL_VERSION,inputs,currency:"USD million",billingUnit:billingUnit(inputs.unit),annualThroughput,unusedCapacity:inputs.capacity-annualThroughput,initialCapex,annualRevenue,annualVariableOpex,annualOperatingCost,annualOperatingCashFlow,netPresentValue,undiscountedPaybackYears:payback!==null&&payback<=inputs.horizonYears?payback:null,cashFlows};
}
export function snapshotMatches(result:SimulationResult,input:SimulationInput):boolean{
  return result.modelVersion===MODEL_VERSION&&JSON.stringify(result.inputs)===JSON.stringify(validateSimulationInput(input));
}
export function exportSimulation(result:SimulationResult):string{
  return JSON.stringify({schemaVersion:1,description:"Hypothetical ATLAS model; constant USD, not live or forecast data.",...result},null,2)+"\n";
}
