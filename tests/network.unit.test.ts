import {describe,expect,it} from "vitest";
import {builtInAssets,type Asset} from "../src/domain/assets";
import {energyAssets} from "../src/domain/energy";
import {transportAssets} from "../src/domain/transport";
import {hubs,type Coordinates} from "../src/domain/scenario";
import {demoSchedules,temporalAssets} from "../src/domain/temporal";
import {buildNetwork,coordinateId,omitHypothetical,pathSegments,shortestPath,summarizeNetwork} from "../src/domain/network";

const vertex=(x:number,y=0):Coordinates=>[x,y];
const line=(id:string,points:Coordinates[],category:Asset["category"]="rail",status:Asset["status"]="hypothetical"):Asset=>({id,name:id,geometry:{type:"LineString",coordinates:points},category,status,declaredStatus:"hypothetical",country:null,source:{kind:"scenario",label:"fictional",url:null}});
const a=vertex(0),b=vertex(1),c=vertex(2),d=vertex(1,1);
const graphOf=(assets:Asset[])=>buildNetwork(assets,"transport","hypothetical");
const id=coordinateId;
describe("schematic graph",()=>{
  it("builds exact waypoint topology for the illustrative transport network",()=>{
    const graph=buildNetwork(builtInAssets,"transport","hypothetical"),summary=summarizeNetwork(graph);
    expect(summary).toMatchObject({nodes:9,edges:8,components:1,bridges:8,cycleRank:0,connectedPairs:36});
    expect(summary.degrees[0]).toMatchObject({node:{label:"Baku"},neighbors:3,centrality:3/8});
    const path=shortestPath(graph,id(hubs[0].coordinates),id(hubs.at(-1)!.coordinates))!;
    expect(path.edges).toHaveLength(7);expect(path.nodes[0].label).toBe("Istanbul");expect(path.nodes.at(-1)!.label).toBe("Tashkent");
    expect(path.distanceKm).toBeCloseTo(path.edges.reduce((s,e)=>s+e.lengthKm,0),8);
    expect(pathSegments(path)).toHaveLength(7);
  });
  it("does not infer crossing or near-vertex connections",()=>{
    const graph=graphOf([line("a",[a,c]),line("cross",[vertex(1,-1),d]),line("near",[vertex(2.000001),vertex(3)])]);
    expect(summarizeNetwork(graph).components).toBe(3);
    expect(shortestPath(graph,id(a),id(d))).toBeNull();
  });
  it("explicit shared intermediate vertex connects separate lines",()=>{
    const graph=graphOf([line("main",[a,b,c]),line("join",[b,d])]);
    expect(summarizeNetwork(graph)).toMatchObject({nodes:4,edges:3,components:1,bridges:3});
    expect(shortestPath(graph,id(a),id(d))?.edges.map(e=>e.assetId)).toEqual(["main","join"]);
  });
  it("parallel edges have no false bridges, and centrality counts unique neighbors",()=>{
    const graph=graphOf([line("parallel-1",[a,b]),line("parallel-2",[a,b]),line("tail",[b,c])]);
    expect(summarizeNetwork(graph)).toMatchObject({nodes:3,edges:3,components:1,bridges:1,cycleRank:1});
    expect(summarizeNetwork(graph).degrees[0].neighbors).toBe(2);
    expect(summarizeNetwork(omitHypothetical(graph,"parallel-1")).bridges).toBe(2);
  });
  it("chooses the shorter geometric path and recalculates after a hypothetical omission",()=>{
    const graph=graphOf([line("detour",[a,d,c]),line("direct",[a,b,c])]);
    const baseline=shortestPath(graph,id(a),id(c))!;
    expect(baseline.edges.map(e=>e.assetId)).toEqual(["direct","direct"]);
    const changed=omitHypothetical(graph,"direct"),path=shortestPath(changed,id(a),id(c))!;
    expect(path.distanceKm).toBeGreaterThan(baseline.distanceKm);
    expect(changed.nodes).toEqual(graph.nodes);expect(graph.edges).toHaveLength(4);
    expect(summarizeNetwork(changed).isolated).toBe(1);
  });
  it("omits only hypothetical assets while preserving baseline nodes and pair denominator",()=>{
    const graph=buildNetwork(builtInAssets,"transport","hypothetical"),changed=omitHypothetical(graph,"atlas-route-2");
    expect(summarizeNetwork(changed)).toMatchObject({nodes:9,components:2,connectedPairs:18});
    expect(shortestPath(changed,id(hubs[0].coordinates),id(hubs.at(-1)!.coordinates))).toBeNull();
    const mixed=buildNetwork([...energyAssets,...transportAssets],"energy","mixed");
    expect(omitHypothetical(mixed,"energy-scp")).toBe(mixed);
  });
  it("excludes drafts, unverified imports, point-only references and zero-length segments",()=>{
    const graph=graphOf([line("draft-1",[a,c]),line("unknown",[a,c],"rail","unverified"),line("valid",[a,a,b]),builtInAssets[0]]);
    expect(graph.edges.map(e=>e.assetId)).toEqual(["valid"]);expect(graph.nodes).toHaveLength(2);
  });
  it("limits scope and source inclusion without upgrading project provenance",()=>{
    const all=[...builtInAssets,...energyAssets,...transportAssets];
    expect(buildNetwork(all,"energy","hypothetical").edges.every(e=>e.assetId==="atlas-route-5")).toBe(true);
    const mixed=buildNetwork(all,"energy","mixed");
    expect(mixed.edges.some(e=>e.assetId==="energy-central-d"&&e.status==="sourced")).toBe(true);
    expect(mixed.edges.every(e=>e.category==="energy")).toBe(true);
    expect(buildNetwork(all,"maritime","mixed").edges.every(e=>e.category==="maritime")).toBe(true);
  });
  it("supports empty and identical endpoint queries",()=>{
    const graph=graphOf([]);expect(summarizeNetwork(graph)).toMatchObject({components:0,cycleRank:0,bridges:0,connectedPairs:0});expect(shortestPath(graph,id(a),id(b))).toBeNull();
    const one=graphOf([line("edge",[a,b])]);expect(shortestPath(one,id(a),id(a))).toMatchObject({distanceKm:0,edges:[]});
  });
  it("honors temporal eligibility without estimating operational readiness",()=>{
    const early=buildNetwork(temporalAssets(builtInAssets,"scenario",2026,demoSchedules),"transport","hypothetical");
    const late=buildNetwork(temporalAssets(builtInAssets,"scenario",2040,demoSchedules),"transport","hypothetical");
    expect(early.edges).toHaveLength(4);expect(late.edges).toHaveLength(8);
    expect(buildNetwork(temporalAssets(builtInAssets,"evidence",2026,demoSchedules),"transport","hypothetical").nodes).toHaveLength(0);
  });
});
