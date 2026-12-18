import {bench,describe} from "vitest";
import {analyzeNetwork} from "../src/domain/network-analysis";
import {builtInAssets,parseGeoJson} from "../src/domain/assets";
import {parseSimulationDraft,defaultDraft,exampleSource,runSimulation} from "../src/domain/simulation";
const assets=parseGeoJson(JSON.stringify({type:"FeatureCollection",features:[{type:"Feature",id:"bench",geometry:{type:"LineString",coordinates:Array.from({length:2000},(_,i)=>[i/100,10])},properties:{name:"Synthetic benchmark rail",category:"rail",status:"hypothetical"}}]}));
const base={scope:"transport" as const,evidence:"hypothetical" as const,origin:"0,10",destination:"19.99,10",omission:""};
const input=parseSimulationDraft({...defaultDraft,horizonYears:"40"},exampleSource,"Mt/year");
describe("bounded analytical workloads (pure CPU, no browser/GPU)",()=>{
  bench("catalog graph",()=>{analyzeNetwork({...base,assets:builtInAssets});});
  bench("2,000-position graph and end-to-end path",()=>{analyzeNetwork({...base,assets});});
  bench("40-year economic simulation",()=>{runSimulation(input);});
});
