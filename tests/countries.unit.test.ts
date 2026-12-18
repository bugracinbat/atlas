import { describe,it,expect } from "vitest";
import { countryProvider,countryValue,formatCountryValue,countryColor,overlayColors,overlayLegend,compareCountries,countryMetrics,countrySources } from "../src/domain/countries";
import { countryAt,countryCenter,countryChoices } from "../src/geospatial/countries";
import { toCartesian } from "../src/geospatial/sphere";
describe("country intelligence snapshot",()=>{
  it("contains nine unique mapped regional profiles",()=>{
    const profiles=countryProvider.list();
    expect(profiles).toHaveLength(9);
    expect(new Set(profiles.map(p=>p.id)).size).toBe(9);
    for(const p of profiles){expect(countryChoices.find(c=>c.id===p.id)?.name).toBe(p.name);expect(countryCenter(p.id)).not.toBeNull();}
  });
  it("preserves the source values and converts GDP millions to USD",()=>{
    expect(countryValue(countryProvider.get("792"),"gdp")).toBeCloseTo(1597293230000);
    expect(countryValue(countryProvider.get("031"),"population")).toBe(10246996);
    expect(countryValue(countryProvider.get("860"),"area")).toBe(448923);
  });
  it("computes GDP per capita from same-year inputs",()=>{
    expect(countryValue(countryProvider.get("792"),"gdpPerCapita")).toBeCloseTo(1597293230000/85878556);
    expect(countrySources.gdp.year).toBe(countrySources.population.year);
    expect(countrySources.area.year).toBe(2024);
  });
  it("never treats missing observations as zero",()=>{
    for(const metric of countryMetrics){expect(countryValue(undefined,metric)).toBeNull();expect(formatCountryValue(null,metric)).toBe("No data");expect(countryColor("840",metric)).toBeNull();}
  });
  it("uses deterministic bins and distinct no-data colors",()=>{
    expect(countryColor("792","gdp")).toBe(overlayColors[3]);
    expect(countryColor("051","gdp")).toBe(overlayColors[0]);
    expect(countryColor("792","none")).toBeNull();
    expect(overlayLegend("gdp")).toHaveLength(4);
  });
  it("compares within one metric and scales to the maximum",()=>{
    const a=countryProvider.get("792"),b=countryProvider.get("398");
    const result=compareCountries(a,b,"gdp");
    expect(result.firstPercent).toBe(100);expect(result.secondPercent).toBeCloseTo(306239.21/1597293.23*100);
    expect(compareCountries(undefined,b,"gdp")).toMatchObject({first:null,firstPercent:0,secondPercent:100});
    expect(compareCountries(undefined,undefined,"area")).toMatchObject({first:null,second:null,firstPercent:0,secondPercent:0});
  });
  it("picks country polygons with leading-zero identifiers and excludes open ocean",()=>{
    expect(countryAt([35,39])).toBe("792");
    expect(countryAt([47.5,40.4])).toBe("031");
    expect(countryAt([44.5,40.2])).toBe("051");
    expect(countryAt([-140,0])).toBeNull();
  });
  it("maps a globe surface coordinate back to geographic longitude/latitude",()=>{
    const [x,y,z]=toCartesian([35,39]);
    expect(countryAt([Math.atan2(-z,x)*180/Math.PI,Math.asin(y)*180/Math.PI])).toBe("792");
  });
});
