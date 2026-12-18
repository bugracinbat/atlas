import {describe,expect,it} from "vitest";
import {builtInAssets,parseGeoJson} from "../src/domain/assets";
import {energyAssets} from "../src/domain/energy";
import {transportAssets} from "../src/domain/transport";
import {clampYear,demoSchedules,nextYear,observationYears,temporalAssets,temporalState,validateSchedule,yearBounds} from "../src/domain/temporal";

const curated=[...energyAssets,...transportAssets];
const all=[...builtInAssets,...curated];
const route=builtInAssets.find(a=>a.id==="atlas-route-1")!;
const tap=energyAssets.find(a=>a.id==="energy-tap")!;
const cku=transportAssets.find(a=>a.id==="transport-cku")!;
describe("temporal evidence and scenarios",()=>{
  it("covers exactly the curated IDs with dated observation years",()=>{
    expect(Object.keys(observationYears).sort()).toEqual(curated.map(a=>a.id).sort());
    expect(Object.values(observationYears).every(y=>Number.isInteger(y)&&y<=2026)).toBe(true);
  });
  it("preserves all catalog records and keeps original ordering",()=>expect(temporalAssets(all,"catalog",2035,demoSchedules)).toEqual(all));
  it("never treats absence of a dated observation as nonexistence",()=>{
    expect(temporalState(tap,"evidence",2025)).toMatchObject({eligible:false,stage:"not-yet-documented",year:2026});
    expect(temporalState(tap,"evidence",2026)).toMatchObject({eligible:true,stage:"reported-operational"});
  });
  it("holds project evidence as project in future regardless of date",()=>{
    expect(temporalState(cku,"evidence",2025).eligible).toBe(false);
    expect(temporalState(cku,"scenario",2040)).toMatchObject({eligible:true,stage:"baseline-project",year:2026});
    expect(temporalState(tap,"scenario",2040).stage).toBe("baseline-operational");
  });
  it("reveals exactly authored milestone boundaries with no status mutation",()=>{
    const original=JSON.stringify(route);
    expect(temporalState(route,"evidence",2026).eligible).toBe(false);
    expect(temporalState(route,"scenario",2026).stage).toBe("hypothetical-planned");
    expect(temporalState(route,"scenario",2028).stage).toBe("hypothetical-construction");
    expect(temporalState(route,"scenario",2032).stage).toBe("hypothetical-operation");
    expect(JSON.stringify(route)).toBe(original);
    const later=builtInAssets.find(a=>a.id==="atlas-route-5")!;
    expect(temporalState(later,"scenario",2029)).toMatchObject({eligible:false,stage:"not-yet-scheduled"});
  });
  it("keeps undated reference points, never upgrades imports",()=>{
    const imported=parseGeoJson(JSON.stringify({type:"FeatureCollection",features:[{type:"Feature",id:"atlas-route-1",geometry:{type:"Point",coordinates:[49,40]},properties:{name:"Claim",category:"energy",status:"hypothetical",planned:2026}}]}))[0];
    const forged={...imported,id:"atlas-route-1"};
    expect(temporalState(forged,"scenario",2040).eligible).toBe(false);
    expect(temporalState(imported,"evidence",2026).eligible).toBe(false);
    expect(temporalState(builtInAssets[0],"evidence",2000).stage).toBe("reference");
  });
  it("allows authored schedules only for supported hypothetical sources",()=>{
    const custom={...route,id:"scenario-corridor-1",source:{...route.source,kind:"scenario" as const}};
    const schedule={planned:2027,construction:2030,operation:2035};
    expect(temporalState(custom,"scenario",2040,{}).eligible).toBe(false);
    expect(temporalState(custom,"scenario",2034,{[custom.id]:schedule}).stage).toBe("hypothetical-construction");
    expect(temporalState(custom,"scenario",2035,{[custom.id]:schedule}).stage).toBe("hypothetical-operation");
    expect(temporalState(custom,"evidence",2026,{[custom.id]:schedule}).eligible).toBe(false);
  });
  it("rejects invalid schedule ordering, noninteger and out-of-bounds values",()=>{
    for(const invalid of [{planned:2028,construction:2028,operation:2035},{planned:2025,construction:2030,operation:2035},{planned:2027.5,construction:2030,operation:2035},{planned:2027,construction:2030,operation:2041}])expect(()=>validateSchedule(invalid)).toThrow();
    const valid={planned:2027,construction:2030,operation:2035};
    expect(validateSchedule(valid)).toEqual(valid);expect(validateSchedule(valid)).not.toBe(valid);
  });
  it("clamps and advances within mode-specific bounds",()=>{
    expect(yearBounds("evidence")).toEqual({min:2000,max:2026});
    expect(clampYear(2035,"evidence")).toBe(2026);
    expect(clampYear(NaN,"scenario")).toBe(2026);
    expect(nextYear(2040,"scenario")).toBe(2040);
    expect(nextYear(2025,"evidence")).toBe(2026);
  });
});
