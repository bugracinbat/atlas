import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("workspace loads, has a map, and fits the viewport",async({page})=>{
  const errors:string[]=[];page.on("pageerror",error=>errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Trans-Caspian corridor"})).toBeVisible();
  await expect(page.getByRole("img",{name:/Interactive 3D globe/})).toBeVisible();
  await expect(page.getByText("Hypothetical scenario",{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test("layers, search, view controls, and inspector are functional",async({page})=>{
  await page.goto("/");
  const rail=page.getByRole("switch",{name:"Rail"});await expect(rail).toHaveAttribute("aria-checked","true");await rail.click();await expect(rail).toHaveAttribute("aria-checked","false");
  await page.getByRole("textbox",{name:"Search assets"}).fill("Georgia");
  await page.getByRole("button",{name:"Tbilisi Georgia"}).click();
  await expect(page.locator(".map-inspector").getByText("Tbilisi",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Globe",exact:true}).click();
  await expect(page.getByRole("button",{name:"Globe",exact:true})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Zoom in"}).click();
  await page.getByRole("button",{name:"Reset map view"}).click();
  await expect(page.getByRole("button",{name:"Globe",exact:true})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Region",exact:true}).click();
  await expect(page.getByRole("img",{name:/Cartographic preview/})).toBeVisible();
  await page.getByRole("button",{name:"Collapse layers"}).click();
  await expect(page.getByRole("textbox",{name:"Search assets"})).not.toBeVisible();
  await page.getByRole("button",{name:"Expand layers"}).click();
  await expect(page.getByRole("textbox",{name:"Search assets"})).toBeVisible();
});
test("model applies new inputs only when explicitly updated",async({page})=>{
  await page.goto("/");
  const capacity=page.getByRole("slider",{name:"Annual capacity"});
  await capacity.focus();await capacity.press("End");
  await expect(page.locator(".model-status")).toHaveText("Inputs changed · update to apply");
  await expect(page.getByText("15.0",{exact:false})).toBeVisible();
  await page.getByRole("button",{name:"Update model preview"}).click();
  await expect(page.getByText("30.0",{exact:false})).toBeVisible();
  await expect(page.locator(".model-status")).toHaveText("Preview calculated from current inputs");
  await page.getByRole("slider",{name:"Scenario year"}).focus();
  await page.getByRole("slider",{name:"Scenario year"}).press("End");
  await expect(page.getByText("MODEL PREVIEW · 2040",{exact:true})).toBeVisible();
});
test("baseline accessibility scan",async({page})=>{
  await page.goto("/");
  const result=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
  expect(result.violations).toEqual([]);
});

test("WebGL renders, rotates with keyboard, zooms and focuses hubs",async({page})=>{
  await page.goto("/");
  const globe=page.getByRole("img",{name:/Interactive 3D globe/});
  await expect(globe).toHaveAttribute("data-camera",/^-?[0-9.]+,/);
  await expect(page.getByText("3D globe · WebGL",{exact:true})).toBeVisible();
  const before=await globe.getAttribute("data-camera");
  await globe.focus();await globe.press("ArrowRight");
  await expect(globe).not.toHaveAttribute("data-camera",before!);
  await page.getByRole("button",{name:"Zoom in"}).click();
  await expect(globe).toHaveAttribute("data-zoom","1.200");
  await page.getByRole("complementary",{name:"Scenario builder"}).getByRole("button",{name:"Istanbul Türkiye"}).click();
  await expect(globe).toHaveAttribute("data-selected","istanbul");
  await page.getByRole("button",{name:"Reset map view"}).click();
  await expect(globe).toHaveAttribute("data-zoom","1.000");
});
test("uses a functional 2D fallback when WebGL is unavailable",async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype,"getContext",{value:function(this:HTMLCanvasElement,kind:string,...args:unknown[]){
      return kind.startsWith("webgl")?null:Reflect.apply(original,this,[kind,...args]);
    }});
  });
  await page.goto("/");
  await expect(page.getByText("2D globe fallback",{exact:true})).toBeVisible();
  await expect(page.getByText(/WebGL unavailable/)).toBeVisible();
  await expect(page.getByRole("img",{name:/Cartographic preview/})).toBeVisible();
  await page.getByRole("button",{name:"Region",exact:true}).click();
  await expect(page.getByRole("img",{name:/Cartographic preview/})).toBeVisible();
  await page.getByRole("button",{name:"Globe",exact:true}).click();
  await expect(page.getByText("2D globe fallback",{exact:true})).toBeVisible();
});

test("GeoJSON import validates atomically, filters and renders in both views",async({page})=>{
  await page.goto("/");
  const globe=page.getByRole("img",{name:/Interactive 3D globe/});
  await expect(globe).toHaveAttribute("data-visible-assets","13");
  const file=page.getByLabel("Import GeoJSON file");
  const sample={type:"FeatureCollection",features:[
    {type:"Feature",id:"one",geometry:{type:"Point",coordinates:[49,40]},properties:{name:"Test terminal",category:"ports",status:"existing",source:"Unverified user assertion"}},
    {type:"Feature",id:"two",geometry:{type:"LineString",coordinates:[[49,40],[54,40]]},properties:{name:"Test connector",category:"maritime",status:"hypothetical",source:"Fictional exercise"}}
  ]};
  await file.setInputFiles({name:"test.geojson",mimeType:"application/geo+json",buffer:Buffer.from(JSON.stringify(sample))});
  await expect(page.getByText(/Imported 2 features/)).toBeVisible();
  await expect(globe).toHaveAttribute("data-visible-assets","15");
  const detail=page.getByLabel("Selected asset details");
  await expect(detail.getByRole("heading",{name:"Test terminal"})).toBeVisible();
  await expect(detail.getByText("Unverified",{exact:true})).toBeVisible();
  await expect(detail.getByText("existing",{exact:true})).toBeVisible();
  await page.getByLabel("Map status").selectOption("unverified");
  await expect(globe).toHaveAttribute("data-visible-assets","1");
  await page.getByRole("button",{name:"Region",exact:true}).click();
  const map=page.getByRole("img",{name:/Cartographic preview/});
  await expect(map).toHaveAttribute("data-visible-assets","1");
  await page.getByLabel("Map status").selectOption("all");
  await page.getByRole("textbox",{name:"Filter catalog"}).fill("Test connector");
  await page.getByRole("button",{name:/Test connector Maritime Hypothetical/}).click();
  await expect(detail.getByText("Approx. surface length")).toBeVisible();
  await expect(detail.getByText(/km$/)).toBeVisible();
  await file.setInputFiles({name:"bad.geojson",mimeType:"application/geo+json",buffer:Buffer.from("{")});
  await expect(page.getByLabel("Infrastructure asset catalog").getByRole("alert")).toHaveText("Invalid JSON document.");
  await expect(map).toHaveAttribute("data-visible-assets","15");
  await page.getByRole("button",{name:"Clear import (2)"}).click();
  await expect(map).toHaveAttribute("data-visible-assets","13");
  await expect(detail.getByRole("heading",{name:"Baku"})).toBeVisible();
});

test("country intelligence displays dated data, comparison and missing values",async({page})=>{
  await page.goto("/");
  const panel=page.getByLabel("Country intelligence",{exact:true});
  const profile=panel.getByLabel("Country profile");
  await expect(profile.getByRole("heading",{name:"Türkiye"})).toBeVisible();
  await expect(profile.getByText("$1.6T",{exact:true})).toBeVisible();
  await expect(profile.getByText("2024 · World Bank WDI",{exact:true})).toBeVisible();
  const compare=panel.getByLabel("Country comparison");
  await expect(compare.locator(".country-bars").getByText("Kazakhstan",{exact:true})).toBeVisible();
  await panel.getByLabel("Comparison metric").selectOption("population");
  await expect(compare.getByText("20,843,754",{exact:true})).toBeVisible();
  await panel.getByLabel("Explore country").selectOption("398");
  await expect(compare.getByText("Choose a different country to compare.")).toBeVisible();
  await panel.getByLabel("Explore country").selectOption("840");
  await expect(profile.getByText("No snapshot data",{exact:true})).toBeVisible();
  await expect(compare.getByText("No data",{exact:true})).toBeVisible();
  await panel.getByLabel("Explore country").selectOption("031");
  await expect(profile.getByRole("heading",{name:"Azerbaijan"})).toBeVisible();
  await page.getByRole("slider",{name:"Scenario year"}).focus();
  await page.getByRole("slider",{name:"Scenario year"}).press("End");
  await expect(profile.getByText("10,246,996",{exact:true})).toBeVisible();
});

test("country mode and thematic layer synchronize across globe and regional view",async({page})=>{
  await page.goto("/");
  const globe=page.getByRole("img",{name:/Interactive 3D globe/});
  await expect(globe).toHaveAttribute("data-camera",/^-?[0-9.]+,/);
  await page.getByLabel("Explore country").selectOption("792");
  await page.getByLabel("Map indicator").selectOption("gdp");
  await expect(globe).toHaveAttribute("data-country","792");
  await expect(globe).toHaveAttribute("data-overlay","gdp");
  await expect(page.getByLabel("Indicator legend").getByText("No snapshot data")).toBeVisible();
  // Reset points the camera at [48E, 41N], within Azerbaijan.
  await page.getByRole("button",{name:"Reset map view"}).click();
  await expect.poll(async()=>{
    const camera=(await globe.getAttribute("data-camera"))!.split(",").map(Number);
    return Math.abs(Math.atan2(-camera[2],camera[0])*180/Math.PI-48)<.02;
  }).toBe(true);
  await globe.click();
  await expect(page.getByLabel("Explore country")).toHaveValue("031");
  await page.getByRole("button",{name:"Region",exact:true}).click();
  const map=page.getByRole("img",{name:/Cartographic preview/});
  await expect(map).toHaveAttribute("data-country","031");
  await expect(map).toHaveAttribute("data-overlay","gdp");
  await page.getByLabel("Explore country").selectOption("398");
  await expect(map).toHaveAttribute("data-country","398");
  await page.getByRole("button",{name:"Reset map view"}).click();
  const position=await map.evaluate(el=>({x:el.clientWidth*.5,y:el.clientHeight*.51}));
  await map.click({position});
  await expect(page.getByLabel("Explore country")).toHaveValue("031");
  await page.getByRole("button",{name:"Assets",exact:true}).click();
  await expect(map).toHaveAttribute("data-country","");
  await expect(map).toHaveAttribute("data-overlay","gdp");
});

test("energy catalog filters and preserves source-specific capacity semantics across renderers",async({page})=>{
  await page.goto("/");
  const panel=page.getByRole("region",{name:"Energy network",exact:true});
  const globe=page.getByRole("img",{name:/Interactive 3D globe/});
  await expect(globe).toHaveAttribute("data-visible-assets","13");
  await panel.getByRole("button",{name:"Show energy layer"}).click();
  await expect(globe).toHaveAttribute("data-visible-assets","21");
  await panel.getByLabel("Energy commodity").selectOption("gas");
  await panel.getByLabel("Energy lifecycle").selectOption("documented-proposed");
  await expect(globe).toHaveAttribute("data-visible-assets","14");
  await panel.getByRole("button",{name:/Central Asia–China Gas Pipeline \(Line D\)/}).click();
  const detail=panel.getByLabel("Selected energy details");
  await expect(detail.getByText("Reported planned",{exact:true})).toBeVisible();
  await expect(detail.getByText("1.1 Tcf/year",{exact:true})).toBeVisible();
  await expect(detail.getByText(/Planned capacity in EIA table 4/)).toBeVisible();
  await expect(detail.getByRole("link",{name:/Capacity source/})).toHaveAttribute("href",/eia\.gov/);
  await expect(globe).toHaveAttribute("data-selected","energy-central-d");
  const assetDetail=page.getByLabel("Selected asset details");
  await expect(assetDetail.getByRole("link",{name:"View energy source and capacity details"})).toHaveAttribute("href","#energy-network");
  await expect(assetDetail.getByText("Approx. surface length",{exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Region",exact:true}).click();
  const map=page.getByRole("img",{name:/Cartographic preview/});
  await expect(map).toHaveAttribute("data-visible-assets","14");
  await panel.getByLabel("Energy lifecycle").selectOption("all");
  await panel.getByLabel("Energy commodity").selectOption("oil");
  await expect(map).toHaveAttribute("data-visible-assets","15");
  await panel.getByRole("button",{name:/Ceyhan oil export hub/}).click();
  await expect(detail.getByText("Not published in snapshot",{exact:true})).toBeVisible();
  await expect(detail.getByText(/City-region reference/)).toBeVisible();
  await panel.getByRole("button",{name:"Hide energy layer"}).click();
  await expect(map).toHaveAttribute("data-visible-assets","13");
  await expect(detail.getByText(/Hidden on map/)).toBeVisible();
});

test("energy import cannot masquerade as documented operational data",async({page})=>{
  await page.goto("/");
  const panel=page.getByRole("region",{name:"Energy network",exact:true});
  const sample={type:"FeatureCollection",features:[{type:"Feature",id:"energy-tanap",geometry:{type:"Point",coordinates:[30,40]},properties:{name:"Unverified pipeline assertion",category:"energy",status:"existing",energy:{commodity:"gas",reportedLifecycle:"existing"},sourceKind:"curated"}}]};
  await page.getByLabel("Import GeoJSON file").setInputFiles({name:"assertion.geojson",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(sample))});
  await expect(page.getByText(/Imported 1 feature/)).toBeVisible();
  await panel.getByLabel("Energy lifecycle").selectOption("documented-operating");
  await expect(panel.getByRole("button",{name:/Unverified pipeline assertion/})).toHaveCount(0);
  await panel.getByLabel("Energy lifecycle").selectOption("unverified");
  await expect(panel.getByRole("button",{name:/Unverified pipeline assertion/})).toBeVisible();
  await expect(panel.getByLabel("Selected energy details").getByText(/No curated energy metadata/)).toBeVisible();
  await expect(page.getByLabel("Selected asset details").getByText("Unverified",{exact:true})).toBeVisible();
});

test("transport explorer synchronizes documented modes, project evidence and map visibility",async({page})=>{
  await page.goto("/");
  const panel=page.getByRole("region",{name:"Transportation network",exact:true});
  const globe=page.getByRole("img",{name:/Interactive 3D globe/});
  await expect(globe).toHaveAttribute("data-visible-assets","13");
  await panel.getByRole("button",{name:/Baku–Tbilisi–Kars/}).click();
  await expect(globe).toHaveAttribute("data-visible-assets","20");
  await expect(globe).toHaveAttribute("data-selected","transport-btk");
  const details=panel.getByLabel("Selected transportation details");
  await expect(details.getByText("5 million tonnes/year",{exact:true})).toBeVisible();
  await expect(details.getByText(/not observed throughput/)).toBeVisible();
  await expect(details.getByRole("link",{name:/Status source/})).toHaveAttribute("href",/gov\.kz/);
  const assetDetail=page.getByLabel("Selected asset details");
  await expect(assetDetail.getByRole("link",{name:"View transportation source details"})).toHaveAttribute("href","#transport-network");
  await expect(assetDetail.getByText("Approx. surface length",{exact:true})).toHaveCount(0);
  await panel.getByLabel("Transport mode").selectOption("rail");
  await panel.getByLabel("Transport lifecycle").selectOption("proposed");
  await expect(globe).toHaveAttribute("data-visible-assets","14");
  await panel.getByRole("button",{name:/China–Kyrgyzstan–Uzbekistan/}).click();
  await expect(details.getByText(/construction as underway/)).toBeVisible();
  await expect(details.getByText("Not published in snapshot",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Region",exact:true}).click();
  const map=page.getByRole("img",{name:/Cartographic preview/});
  await expect(map).toHaveAttribute("data-visible-assets","14");
  await panel.getByLabel("Transport mode").selectOption("ferry");
  await expect(panel.getByText("No matching transportation features.")).toBeVisible();
  await expect(map).toHaveAttribute("data-visible-assets","13");
  await panel.getByLabel("Transport lifecycle").selectOption("existing");
  await expect(map).toHaveAttribute("data-visible-assets","15");
  await panel.getByRole("button",{name:/Alat–Kuryk/}).click();
  await expect(details.getByText(/No frequency, timetable/)).toBeVisible();
  await panel.getByRole("button",{name:"Hide documented transport"}).click();
  await expect(map).toHaveAttribute("data-visible-assets","13");
  await expect(details.getByText(/Hidden on map/)).toBeVisible();
});

test("corridor draft validates, previews on both renderers, saves, edits, cancels and deletes",async({page})=>{
  await page.goto("/");
  const editor=page.getByRole("region",{name:"Corridor editor",exact:true});
  const globe=page.getByRole("img",{name:/Interactive 3D globe/});
  await expect(globe).toHaveAttribute("data-visible-assets","13");
  await editor.getByRole("button",{name:"New corridor"}).click();
  await editor.getByLabel("Corridor name").fill("Caspian concept");
  await editor.getByRole("button",{name:"Save corridor",exact:true}).click();
  await expect(editor.getByRole("alert")).toHaveText("Add 2–32 waypoints.");
  await editor.getByLabel("Reference city").selectOption("baku");
  await editor.getByRole("button",{name:"Add city"}).click();
  await editor.getByLabel("Reference city").selectOption("aktau");
  await editor.getByRole("button",{name:"Add city"}).click();
  await expect(globe).toHaveAttribute("data-visible-assets","16");
  await editor.getByLabel("Assumed capacity",{exact:true}).fill("10");
  await editor.getByLabel("Assumed utilization (%)").fill("80");
  await page.getByRole("button",{name:"Region",exact:true}).click();
  const map=page.getByRole("img",{name:/Cartographic preview/});
  await expect(map).toHaveAttribute("data-visible-assets","16");
  await editor.getByRole("button",{name:"Save corridor",exact:true}).click();
  await expect(map).toHaveAttribute("data-visible-assets","14");
  await expect(editor.getByText("10 Mt/year · 80% assumed",{exact:true})).toBeVisible();
  const detail=page.getByLabel("Selected asset details");
  await expect(detail.getByText("Hypothetical",{exact:true})).toBeVisible();
  await expect(detail.getByRole("link",{name:"Manage hypothetical corridor"})).toBeVisible();
  await editor.getByRole("button",{name:"Edit Caspian concept"}).click();
  await editor.getByLabel("Corridor name").fill("Unsaved change");
  await editor.getByRole("button",{name:"Cancel draft"}).click();
  await expect(editor.getByRole("button",{name:/Caspian concept Rail/})).toBeVisible();
  await editor.getByRole("button",{name:"Edit Caspian concept"}).click();
  await editor.getByLabel("Corridor name").fill("Revised concept");
  await editor.getByRole("button",{name:"Move waypoint 2 up"}).click();
  await expect(editor.getByLabel("Longitude 1")).toHaveValue("51.1694");
  await editor.getByRole("button",{name:"Save changes"}).click();
  await expect(editor.getByRole("button",{name:/Revised concept Rail/})).toBeVisible();
  await page.getByRole("switch",{name:"Rail"}).click();
  await expect(editor.getByText(/2 waypoints · Hidden/)).toBeVisible();
  await editor.getByRole("button",{name:"Delete Revised concept"}).click();
  await expect(editor.getByText("No custom corridors saved.",{exact:false})).toBeVisible();
  await expect(page.getByLabel("Selected asset details").getByText("Baku",{exact:true})).toBeVisible();
});

test("map picking adds geographic waypoints on WebGL and regional canvas without altering saved assets",async({page})=>{
  await page.goto("/");
  const globe=page.getByRole("img",{name:/Interactive 3D globe/});
  await expect(globe).toHaveAttribute("data-camera",/^-?[0-9.]+,/);
  const editor=page.getByRole("region",{name:"Corridor editor",exact:true});
  await editor.getByRole("button",{name:"New corridor"}).click();
  await editor.getByRole("button",{name:"Add points from map"}).click();
  await expect(globe).toHaveAttribute("data-picking","true");
  await globe.click();
  await expect(globe).toHaveAttribute("data-visible-assets","14");
  await page.getByRole("button",{name:"Region",exact:true}).click();
  const map=page.getByRole("img",{name:/Cartographic preview/});
  await expect(map).toHaveAttribute("data-picking","true");
  const target=await map.evaluate(el=>({x:el.clientWidth*.6,y:el.clientHeight*.6}));
  await map.click({position:target});
  await expect(map).toHaveAttribute("data-visible-assets","16");
  await page.getByRole("button",{name:"Finish map picking"}).click();
  await expect(editor.getByLabel("Longitude 1")).not.toHaveValue("");
  await expect(editor.getByLabel("Latitude 2")).not.toHaveValue("");
  await editor.getByRole("button",{name:"Cancel draft"}).click();
  await expect(map).toHaveAttribute("data-visible-assets","13");
  await expect(map).toHaveAttribute("data-picking","false");
});
