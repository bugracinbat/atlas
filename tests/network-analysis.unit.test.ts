import {describe,expect,it} from "vitest";
import {analyzeNetwork,preferNetworkWorker} from "../src/domain/network-analysis";
import {builtInAssets,parseGeoJson} from "../src/domain/assets";
import {coordinateId,buildNetwork,summarizeNetwork,shortestPath} from "../src/domain/network";
import {hubs} from "../src/domain/scenario";
export function largeFixture(count=2000){
  return parseGeoJson(JSON.stringify({type:"FeatureCollection",features:[{type:"Feature",id:"perf-line",geometry:{type:"LineString",coordinates:Array.from({length:count},(_,i)=>[i/100,10])},properties:{name:"Synthetic test corridor",category:"rail",status:"hypothetical"}}]}));
}
const request={assets:builtInAssets,scope:"transport" as const,evidence:"hypothetical" as const,origin:coordinateId(hubs[0].coordinates),destination:coordinateId(hubs.at(-1)!.coordinates),omission:""};
describe("network execution contract",()=>{
  it("keeps the small catalog direct and uses the same algorithms",()=>{
    expect(preferNetworkWorker(builtInAssets)).toBe(false);
    const result=analyzeNetwork(request),graph=buildNetwork(builtInAssets,request.scope,request.evidence);
    expect(result.graph).toEqual(graph);expect(result.summary).toEqual(summarizeNetwork(graph));expect(result.activePath).toEqual(shortestPath(graph,request.origin,request.destination));
  });
  it("uses worker policy at the threshold and retains a 2,000-point graph",()=>{
    expect(preferNetworkWorker(largeFixture(255))).toBe(false);expect(preferNetworkWorker(largeFixture(256))).toBe(true);
    const assets=largeFixture(),result=analyzeNetwork({...request,assets,origin:"0,10",destination:"19.99,10"});
    expect(result.summary).toMatchObject({nodes:2000,edges:1999,components:1,bridges:1999,connectedPairs:1999000});
    expect(result.activePath?.edges).toHaveLength(1999);
    expect(structuredClone(result)).toEqual(result);
  });
  it("uses current scope and omission rather than stale results",()=>{
    const assets=largeFixture(300),first=analyzeNetwork({...request,assets,omission:assets[0].id});
    expect(first.scenarioSummary.components).toBe(300);expect(first.activePath).toBeNull();
    const next=analyzeNetwork({...request,assets,scope:"maritime",omission:assets[0].id});
    expect(next.summary.nodes).toBe(0);expect(next.omission).toBe("");expect(next.baselinePath).toBeNull();
  });
});
