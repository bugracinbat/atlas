import { MODEL_VERSION,SIMULATION_LIMITS,runSimulation, type SimulationInput,type SimulationResult } from "./simulation";

export const COMPARISON_VERSION="atlas-comparison/1.0.0" as const;
export const MAX_ALTERNATIVES=3;
export const SENSITIVITY_PERCENTS=[5,10,20,30,50] as const;
export type SensitivityPercent=(typeof SENSITIVITY_PERCENTS)[number];
export type ScenarioSnapshot={id:string;name:string;result:SimulationResult};
export type ComparisonMetric="netPresentValue"|"initialCapex"|"annualOperatingCashFlow"|"annualThroughput"|"endingCashFlow"|"undiscountedPaybackYears";
export type MetricDelta=Record<ComparisonMetric,number|null>;
export type ComparisonAlternative={scenario:ScenarioSnapshot;delta:MetricDelta};
export type SensitivityField="capacity"|"utilization"|"capexPerKm"|"annualFixedOpex"|"serviceFee"|"variableOpex"|"discountRate";
export type SensitivityRow={field:SensitivityField;label:string;unit:string;baselineValue:number;lowValue:number;highValue:number;lowNpv:number;highNpv:number;lowDelta:number;highDelta:number;bounded:boolean};
export type ComparisonResult={comparisonVersion:typeof COMPARISON_VERSION;modelVersion:typeof MODEL_VERSION;baseline:ScenarioSnapshot;alternatives:ComparisonAlternative[];sensitivityPercent:SensitivityPercent;sensitivity:SensitivityRow[]};

export function captureScenario(id:string,name:string,result:SimulationResult):ScenarioSnapshot{
  const label=name.trim();
  if(!id||id.length>80||!label||label.length>60||/[\u0000-\u001f\u007f]/.test(label))throw new Error("Enter a scenario name (1–60 plain-text characters).");
  if(result.modelVersion!==MODEL_VERSION)throw new Error("Scenario model versions must match.");
  return {id,name:label,result:runSimulation(result.inputs)};
}
/** Compare only like-for-like source identity, geometry length, throughput units and operating horizon.
 * Discount rates may vary because they are explicit comparison assumptions.
 */
export function compatibilityReason(baseline:SimulationInput,candidate:SimulationInput):string|null{
  const a=baseline.source,b=candidate.source;
  if(a.kind!==b.kind||a.id!==b.id||a.category!==b.category||a.lengthKm!==b.lengthKm)return "Use the same corridor and schematic length as the baseline.";
  if(baseline.unit!==candidate.unit)return "Use the same capacity unit as the baseline.";
  if(baseline.horizonYears!==candidate.horizonYears)return "Use the same operating horizon as the baseline.";
  return null;
}
function assertPercent(percent:number):asserts percent is SensitivityPercent{
  if(!SENSITIVITY_PERCENTS.includes(percent as SensitivityPercent))throw new Error("Select a supported sensitivity range.");
}
const bounds:Record<SensitivityField,number>={capacity:SIMULATION_LIMITS.capacity,utilization:SIMULATION_LIMITS.utilization,capexPerKm:SIMULATION_LIMITS.capexPerKm,annualFixedOpex:SIMULATION_LIMITS.annualFixedOpex,serviceFee:SIMULATION_LIMITS.unitPrice,variableOpex:SIMULATION_LIMITS.unitPrice,discountRate:SIMULATION_LIMITS.discountRate};
const fieldLabels:Record<SensitivityField,string>={capacity:"Annual capacity",utilization:"Utilization",capexPerKm:"Capital cost per km",annualFixedOpex:"Fixed operating cost",serviceFee:"Service fee",variableOpex:"Variable operating cost",discountRate:"Discount rate"};
export function sensitivityUnit(field:SensitivityField,input:SimulationInput):string{
  switch(field){case "capacity":return input.unit;case "utilization":case "discountRate":return "%";case "capexPerKm":return "USD M/km";case "annualFixedOpex":return "USD M/year";default:return input.unit==="Mt/year"?"USD/tonne":"USD/thousand m³";}
}
function perturbed(input:SimulationInput,field:SensitivityField,percent:number):{value:number;bounded:boolean}{
  const requested=input[field]*(1+percent/100),value=Math.max(0,Math.min(bounds[field],requested));
  return {value,bounded:value!==requested};
}
/** Named, deterministic bundled assumption changes. No probabilities or forecast values. */
export function presetScenario(baseline:ScenarioSnapshot,direction:"optimistic"|"pessimistic",percent:SensitivityPercent,id:string):ScenarioSnapshot{
  assertPercent(percent);
  if(direction!=="optimistic"&&direction!=="pessimistic")throw new Error("Unknown preset.");
  const source=captureScenario(baseline.id,baseline.name,baseline.result).result.inputs;
  const sign=direction==="optimistic"?1:-1;
  const draft={...source};
  for(const field of ["utilization","serviceFee"] as const)draft[field]=perturbed(source,field,sign*percent).value;
  for(const field of ["capexPerKm","annualFixedOpex","variableOpex"] as const)draft[field]=perturbed(source,field,-sign*percent).value;
  return captureScenario(id,direction==="optimistic"?`Optimistic (${percent}%)`:`Pessimistic (${percent}%)`,runSimulation(draft));
}
export function metricDeltas(baseline:SimulationResult,alternative:SimulationResult):MetricDelta{
  return {netPresentValue:alternative.netPresentValue-baseline.netPresentValue,initialCapex:alternative.initialCapex-baseline.initialCapex,annualOperatingCashFlow:alternative.annualOperatingCashFlow-baseline.annualOperatingCashFlow,annualThroughput:alternative.annualThroughput-baseline.annualThroughput,endingCashFlow:alternative.cashFlows.at(-1)!.cumulativeCashFlow-baseline.cashFlows.at(-1)!.cumulativeCashFlow,undiscountedPaybackYears:baseline.undiscountedPaybackYears===null||alternative.undiscountedPaybackYears===null?null:alternative.undiscountedPaybackYears-baseline.undiscountedPaybackYears};
}
export function sensitivityAnalysis(baseline:SimulationResult,percent:SensitivityPercent):SensitivityRow[]{
  assertPercent(percent);
  const snapshot=captureScenario("sensitivity","Baseline",baseline).result,input=snapshot.inputs;
  return (Object.keys(bounds) as SensitivityField[]).map(field=>{
    const low=perturbed(input,field,-percent),high=perturbed(input,field,percent);
    const lowNpv=runSimulation({...input,[field]:low.value}).netPresentValue,highNpv=runSimulation({...input,[field]:high.value}).netPresentValue;
    return {field,label:fieldLabels[field],unit:sensitivityUnit(field,input),baselineValue:input[field],lowValue:low.value,highValue:high.value,lowNpv,highNpv,lowDelta:lowNpv-snapshot.netPresentValue,highDelta:highNpv-snapshot.netPresentValue,bounded:low.bounded||high.bounded};
  }).sort((a,b)=>Math.max(Math.abs(b.lowDelta),Math.abs(b.highDelta))-Math.max(Math.abs(a.lowDelta),Math.abs(a.highDelta)));
}
export function compareScenarios(baseline:ScenarioSnapshot,alternatives:readonly ScenarioSnapshot[],percent:SensitivityPercent):ComparisonResult{
  if(alternatives.length>MAX_ALTERNATIVES)throw new Error("Compare at most three alternatives.");
  const base=captureScenario(baseline.id,baseline.name,baseline.result),ids=new Set([base.id]),names=new Set([base.name.toLowerCase()]);
  const compared=alternatives.map(candidate=>{
    const scenario=captureScenario(candidate.id,candidate.name,candidate.result);
    if(ids.has(scenario.id)||names.has(scenario.name.toLowerCase()))throw new Error("Scenario names and IDs must be unique.");
    ids.add(scenario.id);names.add(scenario.name.toLowerCase());
    const issue=compatibilityReason(base.result.inputs,scenario.result.inputs);if(issue)throw new Error(issue);
    return {scenario,delta:metricDeltas(base.result,scenario.result)};
  });
  return {comparisonVersion:COMPARISON_VERSION,modelVersion:MODEL_VERSION,baseline:base,alternatives:compared,sensitivityPercent:percent,sensitivity:sensitivityAnalysis(base.result,percent)};
}
export function exportComparison(comparison:ComparisonResult):string{
  return JSON.stringify({schemaVersion:1,description:"Hypothetical comparison; no probabilities, market estimates or forecast.",...comparison},null,2)+"\n";
}
