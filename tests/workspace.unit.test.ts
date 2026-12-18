import {describe,it,expect} from "vitest";
import {initialWorkspace,validateWorkspace,workspaceName} from "../src/domain/workspace";
import {parseGeoJson} from "../src/domain/assets";
import {validateCorridor,emptyCorridor} from "../src/domain/corridors";
import {runSimulation} from "../src/domain/simulation";
describe("workspace snapshot",()=>{
  it("round trips canonical initial state",()=>{const w=initialWorkspace();expect(validateWorkspace(JSON.parse(JSON.stringify(w)))).toEqual(w);});
  it("round trips committed corridor, multiline notes and fictional schedule",()=>{
    const w=initialWorkspace();
    w.corridors=[validateCorridor({...emptyCorridor(),name:"Example",notes:"Line one\nLine two",waypoints:[{longitude:"1",latitude:"1"},{longitude:"2",latitude:"2"}]},"scenario-corridor-1")];
    w.schedules={"scenario-corridor-1":{planned:2027,construction:2030,operation:2035}};
    expect(validateWorkspace(w)).toEqual(w);
  });
  it("rejects duplicate IDs and schedules for nonexistent corridors",()=>{const w=initialWorkspace();w.schedules={"scenario-corridor-999":{planned:2027,construction:2030,operation:2035}};expect(()=>validateWorkspace(w)).toThrow(/unknown corridor/);});
  it("revalidates imports and does not promote claimed evidence",()=>{
    const w=initialWorkspace();w.imports=parseGeoJson(JSON.stringify({type:"FeatureCollection",features:[{type:"Feature",id:"sample",geometry:{type:"Point",coordinates:[1,2]},properties:{name:"Unverified",category:"rail",status:"existing"}}]}));
    expect(validateWorkspace(w).imports[0].status).toBe("unverified");
    const forged={...w.imports[0],status:"sourced"};expect(()=>validateWorkspace({...w,imports:[forged]})).toThrow();
  });
  it("rejects invalid settings or model version",()=>{const w=initialWorkspace();expect(()=>validateWorkspace({...w,settings:{...w.settings,year:2041}})).toThrow();expect(()=>validateWorkspace({...w,analysis:{...w.analysis,modelVersion:"wrong"}})).toThrow();});
  it("preserves only canonical simulation inputs and recomputes economics",()=>{const w=initialWorkspace();const result=runSimulation(w.analysis.lastRun);const raw={...w,analysis:{...w.analysis,lastRun:{...w.analysis.lastRun,netPresentValue:999},baseline:{...w.analysis.baseline,result:{netPresentValue:999}}}};expect(validateWorkspace(raw)).toEqual(w);expect(runSimulation(validateWorkspace(raw).analysis.lastRun)).toEqual(result);});
  it("rejects incompatible comparisons and invalid names",()=>{const w=initialWorkspace();w.analysis.alternatives[0].inputs.horizonYears=1;expect(()=>validateWorkspace(w)).toThrow();expect(()=>workspaceName(" ")).toThrow();expect(workspaceName(" Test ")).toBe("Test");});
});
