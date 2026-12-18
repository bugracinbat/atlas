import {describe,it,expect} from "vitest";
import {transportAssets,matchesTransport,transportCapacityLabel} from "../src/domain/transport";
import {energyAssets,matchesEnergy} from "../src/domain/energy";
import {assetStyleKey,builtInAssets,filterAssets,parseGeoJson,visibleAssets} from "../src/domain/assets";
import {defaultLayers} from "../src/domain/scenario";

describe("transportation snapshot",()=>{
  it("has seven distinct documented features and source-dated regional geometry",()=>{
    expect(transportAssets).toHaveLength(7);
    const ids=[...transportAssets,...energyAssets,...builtInAssets].map(a=>a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for(const asset of transportAssets){
      expect(asset.status).toBe("sourced");
      expect(asset.source.kind).toBe("curated");
      expect(asset.source.url).toMatch(/^https:\/\//);
      expect(asset.transport.retrievedAt).toBe("2026-12-17");
      expect(asset.transport.statusDate).not.toBe("");
      expect(asset.transport.geometryConfidence).toBe("schematic");
      expect(asset.geometry.type).toBe(asset.transport.mode==="port"?"Point":"LineString");
      expect(asset.declaredStatus).toBe(asset.transport.reportedLifecycle);
    }
  });
  it("distinguishes reported construction from operating links",()=>{
    const project=transportAssets.find(a=>a.id==="transport-cku")!;
    expect(project.transport.reportedLifecycle).toBe("proposed");
    expect(project.transport.note).toContain("construction as underway");
    expect(assetStyleKey(project)).toBe("proposed");
    expect(assetStyleKey(transportAssets[0])).toBe("sourced");
  });
  it("separates published capacity from throughput and missing values",()=>{
    expect(transportCapacityLabel(transportAssets[0].transport.capacity)).toBe("5 million tonnes/year");
    expect(transportAssets[0].transport.capacity?.basis).toContain("not observed throughput");
    expect(transportAssets.slice(1).every(a=>a.transport.capacity===null)).toBe(true);
    expect(transportCapacityLabel(null)).toBe("Not published in snapshot");
  });
  it("intersects mode, lifecycle and ordinary visibility filters without hiding other assets",()=>{
    const all=[...builtInAssets,...energyAssets,...transportAssets];
    const visible=(enabled:boolean)=>visibleAssets(all,defaultLayers,"all").filter(a=>matchesTransport(a,enabled,"all","all"));
    expect(visible(false)).toHaveLength(13);
    expect(visible(true)).toHaveLength(20);
    expect(transportAssets.filter(a=>matchesTransport(a,true,"rail","proposed")).map(a=>a.id)).toEqual(["transport-cku"]);
    expect(transportAssets.filter(a=>matchesTransport(a,true,"ferry","proposed"))).toEqual([]);
    expect(transportAssets.filter(a=>matchesTransport(a,true,"port","existing"))).toHaveLength(2);
    expect(visibleAssets(transportAssets,{...defaultLayers,rail:false},"sourced")).toHaveLength(4);
    expect(matchesTransport(energyAssets[0],false,"ferry","proposed")).toBe(true);
    expect(matchesEnergy(transportAssets[0],"oil","documented-proposed")).toBe(true);
    expect(filterAssets(all,"Baku–Tbilisi–Kars")).toContain(transportAssets[0]);
  });
  it("does not trust imported transport or source metadata",()=>{
    const raw={type:"FeatureCollection",features:[{type:"Feature",id:"transport-btk",geometry:{type:"LineString",coordinates:[[30,40],[31,41]]},properties:{name:"Claimed railway",category:"rail",status:"existing",transport:{mode:"rail",reportedLifecycle:"existing"},sourceKind:"curated"}}]};
    const imported=parseGeoJson(JSON.stringify(raw))[0];
    expect(imported.id).toBe("import-transport-btk");
    expect(imported.status).toBe("unverified");
    expect(imported.source.kind).toBe("import");
    expect(imported.transport).toBeUndefined();
    expect(matchesTransport(imported,false,"ferry","proposed")).toBe(true);
    raw.features[0].properties.status="sourced";
    expect(()=>parseGeoJson(JSON.stringify(raw))).toThrow();
  });
});
