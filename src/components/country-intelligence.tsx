"use client";
import { useState } from "react";
import { Earth, ChartNoAxesColumnIncreasing } from "lucide-react";
import { countryProvider,countrySources,countryMetrics,countryValue,formatCountryValue,compareCountries,overlayLegend,type CountryMetric,type CountryOverlay } from "@/src/domain/countries";
import { countryChoices,countryName } from "@/src/geospatial/countries";
import { SectionHeading } from "./ui";
type Props={selected:string;onSelect:(id:string)=>void;overlay:CountryOverlay;onOverlay:(mode:CountryOverlay)=>void};
export function CountryIntelligence({selected,onSelect,overlay,onOverlay}:Props){
  const [comparison,setComparison]=useState("398");
  const [metric,setMetric]=useState<CountryMetric>("gdp");
  const profile=countryProvider.get(selected),other=countryProvider.get(comparison);
  const result=compareCountries(profile,other,metric);
  const same=selected===comparison;
  return <section className="panel country-panel" aria-label="Country intelligence">
    <SectionHeading icon={<Earth size={18}/>} action={<span className="catalog-count">{countryProvider.list().length} sourced profiles · Offline snapshot</span>}>Country intelligence</SectionHeading>
    <div className="country-toolbar">
      <label className="select-field">Explore country<select value={selected} onChange={e=>onSelect(e.target.value)}>{countryChoices.map(country=><option key={country.id} value={country.id}>{country.name}{countryProvider.get(country.id)?" · Data available":""}</option>)}</select></label>
      <label className="select-field">Map indicator<select value={overlay} onChange={e=>onOverlay(e.target.value as CountryOverlay)}><option value="none">No thematic overlay</option>{countryMetrics.map(key=><option key={key} value={key}>{countrySources[key].label} · {countrySources[key].year}</option>)}</select></label>
      {overlay!=="none"&&<div className="country-legend" aria-label="Indicator legend">{overlayLegend(overlay).map(item=><span key={item.color}><i style={{background:item.color}}/>{item.label}</span>)}<span><i className="no-data-swatch"/>No snapshot data</span></div>}
    </div>
    <div className="country-grid">
      <div className="country-profile" aria-label="Country profile">
        <div className="detail-title"><h3>{countryName(selected)}</h3><span className="evidence-chip reference">{profile?"WDI snapshot":"No snapshot data"}</span></div>
        {profile?<div className="country-metrics">{countryMetrics.map(key=><div className="country-metric" key={key}><span>{countrySources[key].label}</span><strong>{formatCountryValue(countryValue(profile,key),key)}</strong><a href={countrySources[key].url} target="_blank" rel="noreferrer">{countrySources[key].year} · {key==="gdpPerCapita"?"Derived from WDI":"World Bank WDI"}</a></div>)}</div>:<p className="asset-notice">Boundary available, but no published observations are bundled for this country. Missing values are not zero.</p>}
        <p className="asset-notice">Retrieved {countryProvider.retrievedAt}. GDP is nominal USD, not PPP. GDP per capita divides same-year GDP by population. Surface area includes inland water. Scenario year does not change these observations.</p>
      </div>
      <div className="country-compare" aria-label="Country comparison">
        <div className="detail-title"><h3><ChartNoAxesColumnIncreasing size={16}/> Compare countries</h3></div>
        <div className="country-compare-controls"><label className="select-field">Compare with<select value={comparison} onChange={e=>setComparison(e.target.value)}>{countryProvider.list().map(country=><option key={country.id} value={country.id}>{country.name}</option>)}</select></label><label className="select-field">Comparison metric<select value={metric} onChange={e=>setMetric(e.target.value as CountryMetric)}>{countryMetrics.map(key=><option key={key} value={key}>{countrySources[key].label}</option>)}</select></label></div>
        {same?<p className="asset-notice">Choose a different country to compare.</p>:<div className="country-bars">{[{id:selected,value:result.first,percent:result.firstPercent},{id:comparison,value:result.second,percent:result.secondPercent}].map((row,i)=><div key={row.id} className="country-bar"><div><span>{countryName(row.id)}</span><strong>{formatCountryValue(row.value,metric)}</strong></div><div className="metric-track" aria-hidden="true"><span className={i===1?"mint":""} style={{width:row.percent+"%"}}/></div></div>)}</div>}
        <p className="asset-notice">{countrySources[metric].year} · Same indicator and year. Bars scale to the larger available value, not a global rank.</p>
      </div>
    </div>
  </section>;
}
