import { describe, expect, it } from "vitest";
import { calculateThroughput, defaultLayers, filterHubs, hubs, illustrativeRoutes, layers } from "../src/domain/scenario";
describe("deterministic throughput preview", () => {
  it("calculates volume from capacity and utilization",()=>expect(calculateThroughput({capacity:20,utilization:75})).toBe(15));
  it("supports zero and maximum utilization",()=>{
    expect(calculateThroughput({capacity:20,utilization:0})).toBe(0);
    expect(calculateThroughput({capacity:40,utilization:100})).toBe(40);
  });
  it.each([{capacity:-1,utilization:50},{capacity:10,utilization:101},{capacity:10,utilization:-1},{capacity:NaN,utilization:50},{capacity:10,utilization:Infinity}])("rejects invalid input %o",input=>expect(()=>calculateThroughput(input)).toThrow(RangeError));
});
describe("reference data",()=>{
  it("resolves case-insensitive country and hub search",()=>{
    expect(filterHubs("  BAKU ")).toEqual([hubs[4]]);
    expect(filterHubs("Georgia").map(h=>h.id)).toEqual(["tbilisi"]);
    expect(filterHubs("not a hub")).toEqual([]);
    expect(filterHubs("")).toHaveLength(hubs.length);
  });
  it("includes a default setting for every layer",()=>expect(Object.keys(defaultLayers).sort()).toEqual(layers.map(l=>l.id).sort()));
  it("has unique hub IDs, valid coordinates and no unresolved route references",()=>{
    expect(new Set(hubs.map(h=>h.id)).size).toBe(hubs.length);
    for(const hub of hubs){expect(Math.abs(hub.coordinates[0])).toBeLessThanOrEqual(180);expect(Math.abs(hub.coordinates[1])).toBeLessThanOrEqual(90);}
    for(const route of illustrativeRoutes)for(const id of route.hubIds)expect(hubs.some(h=>h.id===id)).toBe(true);
  });
});
