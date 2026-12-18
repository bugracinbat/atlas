import {describe,it,expect} from "vitest";
import {corridorAsset,corridorLength,corridorPreview,emptyCorridor,toDraft,validateCorridor,validateWaypoints,waypointDraft,type CorridorDraft} from "../src/domain/corridors";
import {parseGeoJson,assetStyleKey,builtInAssets} from "../src/domain/assets";
const sample=():CorridorDraft=>({...emptyCorridor(),name:"Test corridor",waypoints:[{longitude:"49",latitude:"40"},{longitude:"53",latitude:"40"}]});
describe("hypothetical corridor domain",()=>{
  it("creates only a hypothetical session asset with its own namespace",()=>{
    const c=validateCorridor(sample(),"scenario-corridor-1"),a=corridorAsset(c);
    expect(a.source.kind).toBe("scenario");expect(a.status).toBe("hypothetical");expect(assetStyleKey(a)).toBe("hypothetical");
    expect(a.geometry).toEqual({type:"LineString",coordinates:[[49,40],[53,40]]});
    expect(builtInAssets.some(asset=>asset.id===a.id)).toBe(false);
    expect(c.assumptions).toBeNull();
  });
  it("requires name and valid coordinate count",()=>{
    expect(()=>validateCorridor(emptyCorridor(),"test")).toThrow(/name/);
    expect(()=>validateWaypoints([])).toThrow(/2–32/);
    expect(()=>validateWaypoints(Array.from({length:33},()=>waypointDraft([0,0])))).toThrow(/2–32/);
  });
  it.each([["","40"],["abc","40"],["Infinity","40"],["181","40"],["49","91"],["49","NaN"],["0x10","40"]])("rejects invalid coordinate %s %s",(longitude,latitude)=>{
    expect(()=>validateWaypoints([{longitude,latitude},{longitude:"53",latitude:"40"}])).toThrow();
  });
  it("rejects consecutive identical or antipodal vertices",()=>{
    expect(()=>validateWaypoints([{longitude:"180",latitude:"10"},{longitude:"-180",latitude:"10"}])).toThrow(/distinct/);
    expect(()=>validateWaypoints([{longitude:"0",latitude:"0"},{longitude:"180",latitude:"0"}])).toThrow(/Antipodal/);
  });
  it("handles antimeridian and preserves manually entered precision on edit",()=>{
    const draft={...sample(),waypoints:[{longitude:"179.123456",latitude:"0"},{longitude:"-179.123456",latitude:"0"}]};
    const c=validateCorridor(draft,"test");
    expect(corridorLength(c.waypoints)).toBeLessThan(200);
    expect(toDraft(c).waypoints).toEqual(draft.waypoints);
    const tiny=validateCorridor({...draft,waypoints:[{longitude:"0.00000001",latitude:"0"},draft.waypoints[1]]},"tiny");
    expect(validateCorridor(toDraft(tiny),"tiny")).toEqual(tiny);
  });
  it("keeps optional typed assumptions separate from geometry and does not infer values",()=>{
    const draft={...sample(),capacity:"12.5",utilization:"75",notes:"example"};
    expect(validateCorridor(draft,"test").assumptions).toEqual({capacity:12.5,unit:"Mt/year",utilization:75});
    expect(()=>validateCorridor({...draft,utilization:""},"test")).toThrow(/utilization/);
    expect(()=>validateCorridor({...draft,utilization:"101"},"test")).toThrow(/utilization/);
    expect(()=>validateCorridor({...draft,capacity:"-1"},"test")).toThrow(/capacity/);
    expect(()=>validateCorridor({...draft,capacityUnit:"bcm/year"},"test")).toThrow(/mass capacity/);
    expect(validateCorridor({...draft,category:"energy",capacityUnit:"bcm/year"},"test").assumptions?.unit).toBe("bcm/year");
  });
  it("renders draft points and a valid line only, without a saved identity",()=>{
    expect(corridorPreview(null)).toEqual([]);
    expect(corridorPreview(sample()).map(a=>a.id)).toEqual(["draft-waypoint-0","draft-waypoint-1","draft-corridor"]);
    expect(corridorPreview({...sample(),waypoints:[{longitude:"",latitude:""},{longitude:"49",latitude:"40"}]}).map(a=>a.id)).toEqual(["draft-waypoint-1"]);
  });
  it("does not let imports create scenario identity",()=>{
    const a=parseGeoJson(JSON.stringify({type:"FeatureCollection",features:[{type:"Feature",id:"scenario-corridor-1",geometry:{type:"LineString",coordinates:[[49,40],[53,40]]},properties:{name:"Import",category:"rail",status:"hypothetical",sourceKind:"scenario",assumptions:{capacity:10}}}]}))[0];
    expect(a.id).toBe("import-scenario-corridor-1");expect(a.source.kind).toBe("import");
  });
});
