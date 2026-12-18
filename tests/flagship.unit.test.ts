import {describe,it,expect} from "vitest";
import {createFlagshipDemo,DEMO_NAME} from "../src/domain/demo";
import {validateWorkspace,restoredSchedules} from "../src/domain/workspace";
import {corridorAsset} from "../src/domain/corridors";
import {runSimulation} from "../src/domain/simulation";
import {builtInAssets,visibleAssets} from "../src/domain/assets";
import {temporalAssets,temporalState} from "../src/domain/temporal";
import {analyzeNetwork} from "../src/domain/network-analysis";
describe("flagship demo",()=>{
  it("is a valid, detached and reproducible workspace with fictional provenance",()=>{
    const first=createFlagshipDemo(),second=createFlagshipDemo();
    expect(validateWorkspace(first)).toEqual(first);expect(second).toEqual(first);
    const asset=corridorAsset(first.corridors[0]);expect(asset).toMatchObject({name:DEMO_NAME,status:"hypothetical",source:{kind:"scenario"}});
    expect(first.analysis.lastRun.source.id).toBe(asset.id);
    expect(runSimulation(first.analysis.lastRun).annualThroughput).toBe(9);
    expect(first.analysis.alternatives).toHaveLength(2);
    first.corridors[0].name="changed";expect(second.corridors[0].name).toBe(DEMO_NAME);
  });
  it("demonstrates timeline visibility and a longer path after omission",()=>{
    const demo=createFlagshipDemo(),asset=corridorAsset(demo.corridors[0]),schedules=restoredSchedules(demo);
    expect(temporalState(asset,"scenario",2026,schedules).eligible).toBe(false);
    expect(temporalState(asset,"scenario",2035,schedules).stage).toBe("hypothetical-operation");
    const visible=visibleAssets(temporalAssets([...builtInAssets,asset],"scenario",2035,schedules),demo.settings.layers,"all");
    const request={assets:visible,scope:demo.settings.networkScope,evidence:demo.settings.networkEvidence,origin:demo.settings.networkOrigin,destination:demo.settings.networkDestination,omission:""};
    const original=analyzeNetwork(request),omitted=analyzeNetwork({...request,omission:asset.id});
    expect(original.activePath?.edges.map(e=>e.assetId)).toEqual([asset.id]);
    expect(omitted.activePath?.distanceKm).toBeGreaterThan(original.activePath!.distanceKm);
  });
});
