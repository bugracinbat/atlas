export const layers = [
  { id: "energy", label: "Energy", description: "Documented schematic energy corridors and hypothetical links" },
  { id: "rail", label: "Rail", description: "Illustrative rail connections" },
  { id: "maritime", label: "Maritime", description: "Illustrative Caspian crossing" },
  { id: "ports", label: "Ports & hubs", description: "Selected geographic reference points" },
  { id: "boundaries", label: "Boundaries", description: "Natural Earth country outlines" },
] as const;
export type LayerId = (typeof layers)[number]["id"];
export type LayerSettings = Record<LayerId, boolean>;
export const defaultLayers: LayerSettings = { energy: false, rail: true, maritime: true, ports: true, boundaries: true };
export type Coordinates = [number, number];
export type Hub = { id: string; name: string; country: string; coordinates: Coordinates; port?: boolean };
export const hubs: Hub[] = [
  { id:"istanbul", name:"Istanbul", country:"Türkiye", coordinates:[28.9784,41.0082] },
  { id:"ankara", name:"Ankara", country:"Türkiye", coordinates:[32.8597,39.9334] },
  { id:"kars", name:"Kars", country:"Türkiye", coordinates:[43.0975,40.6013] },
  { id:"tbilisi", name:"Tbilisi", country:"Georgia", coordinates:[44.793,41.7151] },
  { id:"baku", name:"Baku", country:"Azerbaijan", coordinates:[49.8671,40.4093], port:true },
  { id:"turkmenbasy", name:"Türkmenbaşy", country:"Turkmenistan", coordinates:[52.9697,39.9932], port:true },
  { id:"ashgabat", name:"Ashgabat", country:"Turkmenistan", coordinates:[58.3261,37.9601] },
  { id:"aktau", name:"Aktau", country:"Kazakhstan", coordinates:[51.1694,43.6511], port:true },
  { id:"tashkent", name:"Tashkent", country:"Uzbekistan", coordinates:[69.2401,41.2995] },
];
export type Route = { layer: "energy" | "rail" | "maritime"; hubIds: string[] };
export const illustrativeRoutes: Route[] = [
  { layer:"rail", hubIds:["istanbul","ankara","kars","tbilisi","baku"] },
  { layer:"maritime", hubIds:["baku","turkmenbasy"] },
  { layer:"rail", hubIds:["turkmenbasy","ashgabat","tashkent"] },
  { layer:"maritime", hubIds:["baku","aktau"] },
  { layer:"energy", hubIds:["baku","turkmenbasy","ashgabat"] },
];
export const scenarioBounds = { capacity: { min: 5, max: 40 }, utilization: { min: 0, max: 100 } } as const;
export type ScenarioInput = { capacity: number; utilization: number };
export function calculateThroughput(input: ScenarioInput): number {
  const { capacity, utilization } = input;
  if (!Number.isFinite(capacity) || !Number.isFinite(utilization) || capacity < 0 || utilization < 0 || utilization > 100) {
    throw new RangeError("Capacity must be nonnegative and utilization must be between 0 and 100.");
  }
  return capacity * utilization / 100;
}
export function filterHubs(query: string): Hub[] {
  const value = query.trim().toLocaleLowerCase("en");
  return hubs.filter(hub => (hub.name + " " + hub.country).toLocaleLowerCase("en").includes(value));
}
