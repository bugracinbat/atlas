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
