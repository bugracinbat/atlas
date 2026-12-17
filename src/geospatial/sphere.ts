import { geoInterpolate } from "d3-geo";
import type { Coordinates } from "@/src/domain/scenario";
export type Cartesian = [number,number,number];
export const GLOBE_CENTER: Coordinates = [48,41];
export const ZOOM_LIMITS = { min: .6, max: 1.8 } as const;
export function clampZoom(value:number) { return Math.min(ZOOM_LIMITS.max,Math.max(ZOOM_LIMITS.min,value)); }
/** Matches Three's SphereGeometry UV orientation and an equirectangular texture. */
export function toCartesian([longitude,latitude]:Coordinates,radius=1):Cartesian {
  const lon=longitude*Math.PI/180,lat=latitude*Math.PI/180;
  return [radius*Math.cos(lat)*Math.cos(lon),radius*Math.sin(lat),-radius*Math.cos(lat)*Math.sin(lon)];
}
export function greatCirclePoints(from:Coordinates,to:Coordinates,segments=40,radius=1.012):Cartesian[] {
  if(!Number.isInteger(segments)||segments<1)throw new RangeError("Segments must be a positive integer.");
  const interpolate=geoInterpolate(from,to);
  return Array.from({length:segments+1},(_,i)=>toCartesian(interpolate(i/segments),radius));
}
/** Camera radius necessary to fit a sphere in both vertical and horizontal FOV. */
export function fitDistance(verticalFov:number,aspect:number,radius=1):number {
  if(!Number.isFinite(aspect)||aspect<=0||verticalFov<=0||verticalFov>=180||radius<=0)throw new RangeError("Invalid globe camera dimensions.");
  const vertical=verticalFov*Math.PI/360;
  const horizontal=Math.atan(Math.tan(vertical)*aspect);
  return radius/Math.sin(Math.min(vertical,horizontal))*1.10;
}
