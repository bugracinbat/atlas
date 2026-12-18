import {describe,it,expect} from "vitest";
import {energyAssets,energyStatus,matchesEnergy,capacityLabel} from "../src/domain/energy";
import {assetStyleKey,builtInAssets,parseGeoJson,visibleAssets,mapStyles} from "../src/domain/assets";
import {defaultLayers} from "../src/domain/scenario";
describe("energy snapshot",()=>{
  it("has seven unique curated features with distinct built-in IDs",()=>{
    expect(energyAssets).toHaveLength(7);
    const ids=[...energyAssets,...builtInAssets].map(asset=>asset.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("retains dated source, commodity and geometry confidence on every feature",()=>{
    for(const asset of energyAssets){
      expect(asset.status).toBe("sourced");expect(asset.source.kind).toBe("curated");
      expect(asset.source.url).toMatch(/^https:\/\//);
      expect(asset.energy.geometryConfidence).toBe("schematic");
      expect(asset.energy.statusDate.length).toBeGreaterThan(0);
      expect(asset.energy.retrievedAt).toBe("2026-12-17");
      expect(asset.energy.countries.length).toBeGreaterThan(0);
    }
  });
  it("keeps capacity units and source dates without inventing missing values",()=>{
    expect(capacityLabel(energyAssets.find(a=>a.id==="energy-tanap")!.energy.capacity)).toBe("16 bcm/year");
    expect(capacityLabel(energyAssets.find(a=>a.id==="energy-btc")!.energy.capacity)).toBe("1.2 million bbl/day");
    expect(capacityLabel(energyAssets.find(a=>a.id==="energy-ceyhan")!.energy.capacity)).toBe("Not published in snapshot");
    for(const asset of energyAssets){const cap=asset.energy.capacity;if(cap){expect(cap.value).toBeGreaterThan(0);expect(cap.sourceUrl).toMatch(/^https:\/\//);expect(cap.sourceDate).not.toBe("");}}
  });
  it("distinguishes sourced proposal, operational and hypothetical styles",()=>{
    const proposed=energyAssets.find(a=>a.id==="energy-central-d")!;
    const operating=energyAssets.find(a=>a.id==="energy-scp")!;
    const hypothetical=builtInAssets.find(a=>a.category==="energy")!;
    expect(energyStatus(proposed)).toBe("documented-proposed");expect(energyStatus(operating)).toBe("documented-operating");expect(energyStatus(hypothetical)).toBe("hypothetical");
    expect(assetStyleKey(proposed)).toBe("proposed");expect(assetStyleKey(operating)).toBe("sourced");
    expect(mapStyles.sourced.dash).toHaveLength(0);expect(mapStyles.proposed.dash.length).toBeGreaterThan(0);
  });
  it("filters commodity and lifecycle together without filtering non-energy assets",()=>{
    const assets=[...builtInAssets,...energyAssets];
    expect(assets.filter(a=>a.category==="energy"&&matchesEnergy(a,"gas","documented-operating")).map(a=>a.id)).toEqual(["energy-scp","energy-tanap","energy-tap","energy-central-abc"]);
    expect(assets.filter(a=>a.category==="energy"&&matchesEnergy(a,"gas","documented-proposed")).map(a=>a.id)).toEqual(["energy-central-d"]);
    expect(matchesEnergy(builtInAssets[0],"oil","documented-proposed")).toBe(true);
    expect(visibleAssets(assets,defaultLayers,"sourced")).toHaveLength(0);
    expect(visibleAssets(assets,{...defaultLayers,energy:true},"sourced")).toHaveLength(7);
  });
  it("does not elevate imported lifecycle or forged energy/source metadata",()=>{
    const raw={type:"FeatureCollection",features:[{type:"Feature",id:"energy-scp",geometry:{type:"LineString",coordinates:[[40,40],[41,41]]},properties:{name:"Claimed pipeline",category:"energy",status:"existing",source:"Fake source",energy:{commodity:"gas",reportedLifecycle:"existing"},sourceKind:"curated"}}]};
    const imported=parseGeoJson(JSON.stringify(raw))[0];
    expect(imported.id).toBe("import-energy-scp");
    expect(imported.status).toBe("unverified");expect(imported.source.kind).toBe("import");expect(imported.energy).toBeUndefined();
    expect(energyStatus(imported)).toBe("unverified");
    expect(matchesEnergy(imported,"all","documented-operating")).toBe(false);
    expect(matchesEnergy(imported,"unspecified","unverified")).toBe(true);
    raw.features[0].properties.status="sourced";
    expect(()=>parseGeoJson(JSON.stringify(raw))).toThrow();
  });
});
