/** Dated World Development Indicators snapshot; never extrapolated to scenario year. */
export type CountryMetric = "gdp" | "population" | "gdpPerCapita" | "area";
export type CountryOverlay = "none" | CountryMetric;
export type CountryProfile = { id:string; name:string; gdpMillions:number; population:number; area:number };
export const snapshotDate="2026-12-17";
export const countrySources = {
  gdp: {label:"GDP (current US$)",year:2025,unit:"USD",url:"https://data.worldbank.org/indicator/NY.GDP.MKTP.CD?locations=7E",code:"NY.GDP.MKTP.CD"},
  population:{label:"Population",year:2025,unit:"people",url:"https://data.worldbank.org/indicator/SP.POP.TOTL?locations=7E",code:"SP.POP.TOTL"},
  area:{label:"Surface area",year:2024,unit:"km²",url:"https://data.worldbank.org/indicator/AG.SRF.TOTL.K2?locations=C5",code:"AG.SRF.TOTL.K2"},
  gdpPerCapita:{label:"GDP per capita",year:2025,unit:"USD/person",url:"https://data.worldbank.org/indicator/NY.GDP.MKTP.CD?locations=7E",code:"Derived: GDP / population"},
} as const;
export const countryMetrics:CountryMetric[]=["gdp","population","gdpPerCapita","area"];
// World Bank regional tables: GDP reported in millions of USD (two decimals).
// Natural Earth numeric IDs retained as strings, including leading zeroes.
const rows:readonly CountryProfile[]=[
  {id:"051",name:"Armenia",gdpMillions:29243.45,population:3086700,area:29740},
  {id:"031",name:"Azerbaijan",gdpMillions:75937.65,population:10246996,area:86600},
  {id:"268",name:"Georgia",gdpMillions:38143.61,population:3935766,area:69700},
  {id:"398",name:"Kazakhstan",gdpMillions:306239.21,population:20843754,area:2724902},
  {id:"417",name:"Kyrgyzstan",gdpMillions:22623.75,population:7343064,area:199950},
  {id:"762",name:"Tajikistan",gdpMillions:17660.63,population:10786734,area:141379},
  {id:"792",name:"Türkiye",gdpMillions:1597293.23,population:85878556,area:785350},
  {id:"795",name:"Turkmenistan",gdpMillions:49828.62,population:7618847,area:491209},
  {id:"860",name:"Uzbekistan",gdpMillions:147038.08,population:37053428,area:448923},
];
export interface CountryDataProvider { readonly id:string; readonly retrievedAt:string; list():readonly CountryProfile[]; get(id:string):CountryProfile|undefined }
export const countryProvider:CountryDataProvider={id:"wdi-regional-snapshot",retrievedAt:snapshotDate,list:()=>rows,get:id=>rows.find(row=>row.id===id)};
export function countryValue(profile:CountryProfile|undefined,metric:CountryMetric):number|null {
  if(!profile)return null;
  switch(metric){
    case "gdp":return profile.gdpMillions*1e6;
    case "population":return profile.population;
    case "area":return profile.area;
    case "gdpPerCapita":return profile.population>0?profile.gdpMillions*1e6/profile.population:null;
  }
}
export function formatCountryValue(value:number|null,metric:CountryMetric):string {
  if(value===null)return "No data";
  if(metric==="gdp")return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:2}).format(value);
  if(metric==="gdpPerCapita")return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(value);
  return new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(value)+(metric==="area"?" km²":"");
}
export const overlayColors=["#345c70","#287b92","#25a8be","#56e1dc"] as const;
const thresholds:Record<CountryMetric,readonly number[]>={gdp:[50e9,150e9,500e9],population:[5e6,15e6,40e6],gdpPerCapita:[5000,10000,15000],area:[100000,500000,1000000]};
export function countryColor(id:string,metric:CountryOverlay):string|null {
  if(metric==="none")return null;
  const value=countryValue(countryProvider.get(id),metric);
  if(value===null)return null;
  return overlayColors[thresholds[metric].filter(threshold=>value>=threshold).length];
}
export function overlayLegend(metric:CountryMetric){
  const values=thresholds[metric].map(value=>formatCountryValue(value,metric));
  return overlayColors.map((color,i)=>({color,label:i===0?"Below "+values[0]:i===3?values[2]+" and above":values[i-1]+" – under "+values[i]}));
}
export function compareCountries(a:CountryProfile|undefined,b:CountryProfile|undefined,metric:CountryMetric){
  const first=countryValue(a,metric),second=countryValue(b,metric);
  const max=Math.max(first??0,second??0);
  return {first,second,firstPercent:first===null||!max?0:first/max*100,secondPercent:second===null||!max?0:second/max*100};
}
