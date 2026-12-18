import type { Asset,AssetGeometry } from "./assets";

export type TransportMode="rail"|"ferry"|"port";
export type TransportLifecycle="existing"|"proposed";
export type TransportFacts={
  mode:TransportMode;reportedLifecycle:TransportLifecycle;statusDate:string;retrievedAt:string;
  corridor:string;countries:readonly string[];geometryConfidence:"schematic";
  capacity:{value:number;unit:"million tonnes/year";basis:string;sourceDate:string}|null;note:string;
};
export type TransportAsset=Asset&{category:"rail"|"maritime"|"ports";status:"sourced";transport:TransportFacts;source:{kind:"curated";label:string;url:string}};
export type TransportModeFilter="all"|TransportMode;
export type TransportLifecycleFilter="all"|TransportLifecycle;
export const transportModeLabels:Record<TransportMode,string>={rail:"Rail corridor",ferry:"Maritime ferry",port:"Regional port"};
export const transportLifecycleLabels:Record<TransportLifecycle,string>={existing:"Reported operational",proposed:"Reported project (not operating)"};
export const transportSnapshotDate="2026-12-17";
const wb="https://thedocs.worldbank.org/en/doc/6248f697aed4be0f770d319dcaa4ca52-0080062023/original/Middle-Trade-and-Transport-Corridor-World-Bank-FINAL.pdf";
const asco="https://asco.az/en/pages/7/28/news/2418";
const btk="https://www.gov.kz/memleket/entities/transport/press/news/details/1233114?lang=ru";
const cku="https://invest.gov.kg/en/news/21233";
type Definition={id:string;name:string;geometry:AssetGeometry;sourceLabel:string;sourceUrl:string;facts:Omit<TransportFacts,"retrievedAt"|"geometryConfidence">};
function feature(row:Definition):TransportAsset{
  const mode=row.facts.mode;
  return {id:row.id,name:row.name,geometry:row.geometry,category:mode==="rail"?"rail":mode==="ferry"?"maritime":"ports",status:"sourced",declaredStatus:row.facts.reportedLifecycle,country:row.facts.countries.join(" · "),source:{kind:"curated",label:row.sourceLabel,url:row.sourceUrl},transport:{...row.facts,retrievedAt:transportSnapshotDate,geometryConfidence:"schematic"}};
}
// Rounded regional geometry illustrates network relationships, not surveyed routes, ports or navigation paths.
export const transportAssets:readonly TransportAsset[]=[
  feature({id:"transport-btk",name:"Baku–Tbilisi–Kars railway",geometry:{type:"LineString",coordinates:[[49,40],[45,42],[43,41]]},sourceLabel:"Kazakhstan Ministry of Transport · BTK modernization",sourceUrl:btk,facts:{mode:"rail",reportedLifecycle:"existing",statusDate:"Modernization completed May 2024; retrieved 2026-12-17",corridor:"Azerbaijan · Georgia · Türkiye",countries:["Azerbaijan","Georgia","Türkiye"],capacity:{value:5,unit:"million tonnes/year",basis:"Reported annual post-modernization freight capacity; not observed throughput",sourceDate:"Modernization completed May 2024"},note:"Government reporting describes the upgraded link. Capacity is not a schedule or a guarantee of available train slots."}}),
  feature({id:"transport-kazakh-rail",name:"China–Kazakhstan rail corridor",geometry:{type:"LineString",coordinates:[[81,45],[75,44],[63,46],[52,44]]},sourceLabel:"World Bank · Middle Trade and Transport Corridor",sourceUrl:wb,facts:{mode:"rail",reportedLifecycle:"existing",statusDate:"2023",corridor:"Western China · across Kazakhstan · Caspian coast",countries:["China","Kazakhstan"],capacity:null,note:"The World Bank describes rail connections via Dostyk or Khorgos/Altynkol toward Aktau. One broad illustrative line groups alternative connections; it is not a service itinerary."}}),
  feature({id:"transport-cku",name:"China–Kyrgyzstan–Uzbekistan railway",geometry:{type:"LineString",coordinates:[[76,40],[73,41],[69,41]]},sourceLabel:"Kyrgyz National Investment Agency · December 2026",sourceUrl:cku,facts:{mode:"rail",reportedLifecycle:"proposed",statusDate:"2026-12-15",corridor:"Western China · Kyrgyzstan · Uzbekistan",countries:["China","Kyrgyzstan","Uzbekistan"],capacity:null,note:"The agency reported construction as underway. This is a documented project, not an operating railway; the alignment shown is only regional."}}),
  feature({id:"transport-alat-kuryk",name:"Alat–Kuryk ferry connection",geometry:{type:"LineString",coordinates:[[49,40],[52,43]]},sourceLabel:"ASCO · April 2026 ferry operations",sourceUrl:asco,facts:{mode:"ferry",reportedLifecycle:"existing",statusDate:"2026-04-28",corridor:"Azerbaijan · Caspian Sea · Kazakhstan",countries:["Azerbaijan","Kazakhstan"],capacity:null,note:"Operator reporting confirms this route among its ferry services. No frequency, timetable, route-level capacity or booking availability is inferred."}}),
  feature({id:"transport-alat-turkmenbashi",name:"Alat–Turkmenbashi ferry connection",geometry:{type:"LineString",coordinates:[[49,40],[53,40]]},sourceLabel:"ASCO · April 2026 ferry operations",sourceUrl:asco,facts:{mode:"ferry",reportedLifecycle:"existing",statusDate:"2026-04-28",corridor:"Azerbaijan · Caspian Sea · Turkmenistan",countries:["Azerbaijan","Turkmenistan"],capacity:null,note:"Operator reporting documents this ferry connection; the line does not represent a shipping lane or sailing plan."}}),
  feature({id:"transport-baku-port",name:"Baku / Alat port region",geometry:{type:"Point",coordinates:[49,40]},sourceLabel:"World Bank · Middle Trade and Transport Corridor",sourceUrl:wb,facts:{mode:"port",reportedLifecycle:"existing",statusDate:"2023",corridor:"Western Caspian intermodal region",countries:["Azerbaijan"],capacity:null,note:"The report identifies Baku/Alat as a multimodal transfer port. The marker represents a region, not an individual terminal."}}),
  feature({id:"transport-aktau-port",name:"Aktau port region",geometry:{type:"Point",coordinates:[52,44]},sourceLabel:"World Bank · Middle Trade and Transport Corridor",sourceUrl:wb,facts:{mode:"port",reportedLifecycle:"existing",statusDate:"2023",corridor:"Eastern Caspian intermodal region",countries:["Kazakhstan"],capacity:null,note:"Regional transfer point described in the corridor report; the marker is not a terminal or berth location."}}),
];
export function matchesTransport(asset:Asset,enabled:boolean,mode:TransportModeFilter,lifecycle:TransportLifecycleFilter):boolean{
  const facts=asset.transport;
  return !facts||(enabled&&(mode==="all"||facts.mode===mode)&&(lifecycle==="all"||facts.reportedLifecycle===lifecycle));
}
export function transportCapacityLabel(capacity:TransportFacts["capacity"]):string{
  return capacity?`${capacity.value.toLocaleString("en-US")} ${capacity.unit}`:"Not published in snapshot";
}
