import type { Asset } from "./assets";
import type { Coordinates } from "./scenario";

export type Commodity="gas"|"oil"|"mixed";
export type EnergyKind="pipeline"|"export hub";
export type EnergyLifecycle="existing"|"proposed";
export type CapacityUnit="bcm/year"|"million bbl/day"|"Tcf/year";
export type EnergyCapacity={value:number;unit:CapacityUnit;basis:string;sourceLabel:string;sourceUrl:string;sourceDate:string};
export type EnergyFacts={
  commodity:Commodity;kind:EnergyKind;countries:readonly string[];direction:string;
  reportedLifecycle:EnergyLifecycle;statusDate:string;retrievedAt:string;
  capacity:EnergyCapacity|null;note:string;geometryConfidence:"schematic";
};
export type EnergyAsset=Asset&{category:"energy";status:"sourced";energy:EnergyFacts;source:{kind:"curated";label:string;url:string}};
export type CommodityFilter="all"|Commodity|"unspecified";
export type EnergyStatusFilter="all"|"documented-operating"|"documented-proposed"|"hypothetical"|"unverified";
export const energySnapshotDate="2026-12-17";
export const commodityLabels:Record<Commodity,string>={gas:"Natural gas",oil:"Crude oil",mixed:"Oil and gas"};
export const energyStatusLabels:Record<Exclude<EnergyStatusFilter,"all">,string>={"documented-operating":"Reported operational","documented-proposed":"Reported planned","hypothetical":"Hypothetical","unverified":"Unverified"};
const bp2026="https://www.bp.com/en_az/azerbaijan/home/news/business-updates/2026-first-half-results.html";
const eia="https://www.eia.gov/international/content/analysis/regions_of_interest/Caspian_Sea/pdf/Caspian%20Sea%20Regional%20Analysis%20Brief%202025.pdf";
const tanap="https://www.tanap.com/store/file/tanap-information-note-2023.pdf";
const tap2020="https://www.tap-ag.com/news/news-stories/tap-starts-commercial-operations";
const tap2026="https://www.tap-ag.com/news/tap-stories/six-years-of-operations-tap-continues-to-evolve";
const cnpc="https://www.cnpc.com.cn/en/xhtml/pdf/2018WGCNaturalGas.pdf";
type Definition={id:string;name:string;coordinates:Coordinates[];country:string;sourceLabel:string;sourceUrl:string;facts:Omit<EnergyFacts,"retrievedAt"|"geometryConfidence">};
function pipeline(row:Definition):EnergyAsset{
  return {id:row.id,name:row.name,category:"energy",geometry:{type:"LineString",coordinates:row.coordinates},status:"sourced",declaredStatus:row.facts.reportedLifecycle,country:row.country,source:{kind:"curated",label:row.sourceLabel,url:row.sourceUrl},energy:{...row.facts,retrievedAt:energySnapshotDate,geometryConfidence:"schematic"}};
}
// Rounded regional control points are authored solely to illustrate the broad corridors.
// They do not represent surveyed alignments, infrastructure coordinates or a navigation layer.
export const energyAssets:readonly EnergyAsset[]=[
  pipeline({id:"energy-scp",name:"South Caucasus Pipeline (SCP)",coordinates:[[49,40],[45,41],[42,41]],country:"Azerbaijan · Georgia · Türkiye",sourceLabel:"bp · 2026 first half results",sourceUrl:bp2026,facts:{commodity:"gas",kind:"pipeline",countries:["Azerbaijan","Georgia","Türkiye"],direction:"Azerbaijan → Georgia → Türkiye",reportedLifecycle:"existing",statusDate:"2026 H1",capacity:{value:.9,unit:"Tcf/year",basis:"Post-expansion capacity (EIA table 4)",sourceLabel:"US EIA · Caspian regional brief",sourceUrl:eia,sourceDate:"2025-02"},note:"Operational since 2006 according to bp. The schematic includes the connection toward Türkiye, not a surveyed boundary of the SCP concession."}}),
  pipeline({id:"energy-tanap",name:"Trans-Anatolian Pipeline (TANAP)",coordinates:[[42,41],[34,40],[27,41]],country:"Türkiye",sourceLabel:"TANAP · 2023 information note",sourceUrl:tanap,facts:{commodity:"gas",kind:"pipeline",countries:["Türkiye"],direction:"Eastern Türkiye → western Türkiye → European connection",reportedLifecycle:"existing",statusDate:"2023",capacity:{value:16,unit:"bcm/year",basis:"Reported capacity in 2023 information note",sourceLabel:"TANAP · 2023 information note",sourceUrl:tanap,sourceDate:"2023"},note:"Expansion potential is not counted as operating capacity. Domestic delivery and European exports are not interchangeable."}}),
  pipeline({id:"energy-tap",name:"Trans Adriatic Pipeline (TAP)",coordinates:[[27,41],[23,41],[20,41],[18,40]],country:"Greece · Albania · Italy",sourceLabel:"TAP · Six years of operations",sourceUrl:tap2026,facts:{commodity:"gas",kind:"pipeline",countries:["Greece","Albania","Italy"],direction:"Greece → Albania → Italy (principal corridor)",reportedLifecycle:"existing",statusDate:"2026-11-16",capacity:{value:10,unit:"bcm/year",basis:"Initial commercial design capacity (2020)",sourceLabel:"TAP · Commercial operations",sourceUrl:tap2020,sourceDate:"2020-11-15"},note:"Operator reported an additional 1.2 bcm/year of long-term capacity available in 2026; the displayed initial capacity is not a current total. Direction is conceptual, not a physical flow reading."}}),
  pipeline({id:"energy-btc",name:"Baku–Tbilisi–Ceyhan (BTC)",coordinates:[[49,40],[45,42],[42,40],[36,37]],country:"Azerbaijan · Georgia · Türkiye",sourceLabel:"bp · 2026 first half results",sourceUrl:bp2026,facts:{commodity:"oil",kind:"pipeline",countries:["Azerbaijan","Georgia","Türkiye"],direction:"Azerbaijan → Georgia → Mediterranean Türkiye",reportedLifecycle:"existing",statusDate:"2026 H1",capacity:{value:1.2,unit:"million bbl/day",basis:"Published throughput capacity; not actual throughput",sourceLabel:"bp · History of ACG",sourceUrl:"https://www.bp.com/en_az/azerbaijan/home/who-we-are/operationsprojects/acg2/History-of-ACG.html",sourceDate:"Undated page, retrieved 2026-12-17"},note:"Public reporting confirms the export corridor; map geometry is illustrative. Operatorship transferred in July 2026 according to bp."}}),
  pipeline({id:"energy-central-abc",name:"Central Asia–China Gas Pipeline (A–C)",coordinates:[[63,39],[68,41],[75,43],[82,44]],country:"Turkmenistan · Uzbekistan · Kazakhstan · China",sourceLabel:"US EIA · Caspian regional brief",sourceUrl:eia,facts:{commodity:"gas",kind:"pipeline",countries:["Turkmenistan","Uzbekistan","Kazakhstan","China"],direction:"Central Asia → western China",reportedLifecycle:"existing",statusDate:"2025-02",capacity:{value:55,unit:"bcm/year",basis:"Combined A, B and C annual delivery capacity",sourceLabel:"CNPC · Cross-border gas supply channels",sourceUrl:cnpc,sourceDate:"2018"},note:"Three parallel lines are grouped into a single schematic corridor. The published combined capacity is historical, not a verified current utilization reading."}}),
  pipeline({id:"energy-central-d",name:"Central Asia–China Gas Pipeline (Line D)",coordinates:[[63,39],[68,38],[73,39],[77,41],[81,41]],country:"Turkmenistan · Uzbekistan · Tajikistan · Kyrgyzstan · China",sourceLabel:"US EIA · Caspian regional brief",sourceUrl:eia,facts:{commodity:"gas",kind:"pipeline",countries:["Turkmenistan","Uzbekistan","Tajikistan","Kyrgyzstan","China"],direction:"Central Asia → western China (planned)",reportedLifecycle:"proposed",statusDate:"2025-02",capacity:{value:1.1,unit:"Tcf/year",basis:"Planned capacity in EIA table 4, not operating capacity",sourceLabel:"US EIA · Caspian regional brief",sourceUrl:eia,sourceDate:"2025-02"},note:"Reported planned in February 2025; no present-day construction or commissioning claim is made."}}),
  {id:"energy-ceyhan",name:"Ceyhan oil export hub (regional)",category:"energy",geometry:{type:"Point",coordinates:[36,37]},status:"sourced",declaredStatus:"existing",country:"Türkiye",source:{kind:"curated",label:"bp · 2026 first half results",url:bp2026},energy:{commodity:"oil",kind:"export hub",countries:["Türkiye"],direction:"Mediterranean export region",reportedLifecycle:"existing",statusDate:"2026 H1",retrievedAt:energySnapshotDate,capacity:null,note:"City-region reference, not a terminal or facility location. Terminal capacity is not inferred from pipeline capacity.",geometryConfidence:"schematic"}},
];
export function energyStatus(asset:Asset):Exclude<EnergyStatusFilter,"all">{
  if(asset.status==="sourced"&&asset.energy)return asset.energy.reportedLifecycle==="existing"?"documented-operating":"documented-proposed";
  return asset.status==="hypothetical"?"hypothetical":"unverified";
}
export function matchesEnergy(asset:Asset,commodity:CommodityFilter,lifecycle:EnergyStatusFilter):boolean{
  if(asset.category!=="energy")return true;
  const fuel=asset.energy?.commodity??"unspecified";
  return (commodity==="all"||fuel===commodity)&&(lifecycle==="all"||energyStatus(asset)===lifecycle);
}
export function capacityLabel(capacity:EnergyCapacity|null):string{
  return capacity?`${capacity.value.toLocaleString("en-US")} ${capacity.unit}`:"Not published in snapshot";
}
