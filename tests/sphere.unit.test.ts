import { describe,expect,it } from "vitest";
import { clampZoom, fitDistance, greatCirclePoints, toCartesian } from "../src/geospatial/sphere";
describe("globe geometry",()=>{
  it("aligns longitude and latitude to the texture",()=>{
    expect(toCartesian([0,0])).toEqual([1,0,-0]);
    expect(toCartesian([90,0])[2]).toBeCloseTo(-1);
    expect(toCartesian([0,90])[1]).toBeCloseTo(1);
    expect(toCartesian([-90,0])[2]).toBeCloseTo(1);
  });
  it("keeps great-circle points on a sphere with exact endpoints",()=>{
    const points=greatCirclePoints([28,41],[49,40],20,1.02);
    expect(points).toHaveLength(21);
    for(const point of points)expect(Math.hypot(...point)).toBeCloseTo(1.02);
    points[0].forEach((x,i)=>expect(x).toBeCloseTo(toCartesian([28,41],1.02)[i]));
    points[20].forEach((x,i)=>expect(x).toBeCloseTo(toCartesian([49,40],1.02)[i]));
  });
  it("takes the short path across the antimeridian",()=>{
    const points=greatCirclePoints([179,0],[-179,0],8);
    expect(points[4][0]).toBeCloseTo(-1.012);
    expect(points[4][2]).toBeCloseTo(0);
  });
  it("fits the globe in portrait and clamps zoom",()=>{
    expect(fitDistance(40,.6)).toBeGreaterThan(fitDistance(40,1.5));
    expect(clampZoom(5)).toBe(1.8);expect(clampZoom(.1)).toBe(.6);
  });
  it("rejects invalid resolution and view parameters",()=>{
    expect(()=>fitDistance(40,0)).toThrow(RangeError);
    expect(()=>greatCirclePoints([0,0],[1,1],0)).toThrow(RangeError);
  });
});
