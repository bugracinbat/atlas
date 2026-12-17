import { describe,expect,it } from "vitest";
import { assetAnchor, assetLengthKm, builtInAssets, distanceKm, filterAssets, IMPORT_LIMITS, parseGeoJson, visibleAssets } from "../src/domain/assets";
import { defaultLayers } from "../src/domain/scenario";

const point={type:"Feature",id:"test-point",geometry:{type:"Point",coordinates:[49,40]},properties:{name:"Example hub",category:"ports",status:"existing",source:"User claim",sourceUrl:"https://example.com/source"}};
const line={type:"Feature",id:"test-line",geometry:{type:"LineString",coordinates:[[179,0],[-179,0]]},properties:{name:"Example link",category:"maritime",status:"hypothetical"}};
const collection=(features:unknown[])=>JSON.stringify({type:"FeatureCollection",features});
describe("asset catalog",()=>{
  it("has a unique, typed built-in catalog and no verified infrastructure",()=>{
    expect(new Set(builtInAssets.map(a=>a.id)).size).toBe(builtInAssets.length);
    expect(builtInAssets).toHaveLength(14);
    expect(builtInAssets.every(a=>a.status==="reference"||a.status==="hypothetical")).toBe(true);
  });
  it("searches names and metadata, filters by layer and evidence",()=>{
    expect(filterAssets(builtInAssets,"Georgia").map(a=>a.id)).toEqual(["tbilisi"]);
    expect(visibleAssets(builtInAssets,defaultLayers,"reference")).toHaveLength(9);
    expect(visibleAssets(builtInAssets,defaultLayers,"hypothetical")).toHaveLength(4);
    expect(visibleAssets(builtInAssets,{...defaultLayers,ports:false},"reference")).toEqual([]);
  });
  it("calculates spherical length and robust antimeridian midpoint",()=>{
    expect(distanceKm([0,0],[1,0])).toBeCloseTo(111.195,2);
    const parsed=parseGeoJson(collection([point,line]));
    expect(assetLengthKm(parsed[0])).toBeNull();
    expect(assetLengthKm(parsed[1])).toBeCloseTo(222.39,1);
    expect(Math.abs(assetAnchor(parsed[1])[0])).toBeCloseTo(180,4);
  });
});
describe("bounded GeoJSON parser",()=>{
  it("imports valid points and lines without promoting a lifecycle claim",()=>{
    const assets=parseGeoJson(collection([point,line]));
    expect(assets[0]).toMatchObject({id:"import-test-point",status:"unverified",declaredStatus:"existing",source:{kind:"import",url:"https://example.com/source"}});
    expect(assets[1]).toMatchObject({id:"import-test-line",status:"hypothetical",declaredStatus:"hypothetical"});
  });
  it("accepts missing status/source as explicitly unverified",()=>{
    const asset=parseGeoJson(collection([{...point,properties:{name:"No source",category:"ports"}}]))[0];
    expect(asset.status).toBe("unverified");expect(asset.source.label).toContain("source not supplied");
  });
  it.each([
    ["malformed JSON","{"],
    ["wrong root",JSON.stringify(point)],
    ["custom CRS",JSON.stringify({type:"FeatureCollection",crs:{},features:[point]})],
    ["empty collection",collection([])],
    ["duplicate ids",collection([point,point])],
    ["bad coordinates",collection([{...point,geometry:{type:"Point",coordinates:[181,90]}}])],
    ["wrong dimension",collection([{...point,geometry:{type:"Point",coordinates:[1,2,3]}}])],
    ["polygon",collection([{...point,geometry:{type:"Polygon",coordinates:[]}}])],
    ["unknown category",collection([{...point,properties:{...point.properties,category:"other"}}])],
    ["unknown status",collection([{...point,properties:{...point.properties,status:"verified"}}])],
    ["dangerous URL",collection([{...point,properties:{...point.properties,sourceUrl:"javascript:alert(1)"}}])],
    ["degenerate line",collection([{...line,geometry:{type:"LineString",coordinates:[[1,2],[1,2]]}}])],
    ["unbounded count",collection(Array.from({length:IMPORT_LIMITS.features+1},(_,i)=>({...point,id:i})))],
    ["unbounded positions",collection([{...line,geometry:{type:"LineString",coordinates:Array.from({length:2001},(_,i)=>[i%10,0])}}])],
    ["unbounded bytes"," ".repeat(IMPORT_LIMITS.bytes+1)]
  ])("rejects %s",(_name,text)=>expect(()=>parseGeoJson(text)).toThrow());
});
