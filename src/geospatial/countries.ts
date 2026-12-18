import { geoCentroid, geoContains } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import worldData from "world-atlas/countries-110m.json";
import { countryProvider } from "../domain/countries";
import type { Coordinates } from "../domain/scenario";
const world=worldData as unknown as Topology<{countries:GeometryCollection<{name:string}>}>;
export const countryFeatures=feature(world,world.objects.countries).features.filter(item=>item.id!==undefined);
export const countryChoices=countryFeatures.map(item=>({id:String(item.id),name:countryProvider.get(String(item.id))?.name??String(item.properties?.name??item.id)})).sort((a,b)=>a.name.localeCompare(b.name));
export function countryName(id:string){return countryChoices.find(item=>item.id===id)?.name??"Unknown area";}
export function countryCenter(id:string):Coordinates|null{
  const item=countryFeatures.find(item=>String(item.id)===id);return item?geoCentroid(item):null;
}
export function countryAt(position:Coordinates):string|null{
  const item=countryFeatures.find(item=>geoContains(item,position));return item?String(item.id):null;
}
