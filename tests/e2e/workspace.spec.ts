import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("workspace loads, has a map, and fits the viewport",async({page})=>{
  const errors:string[]=[];page.on("pageerror",error=>errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Trans-Caspian corridor"})).toBeVisible();
  await expect(page.getByRole("img",{name:/Cartographic preview/})).toBeVisible();
  await expect(page.getByText("Hypothetical scenario",{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test("layers, search, view controls, and inspector are functional",async({page})=>{
  await page.goto("/");
  const rail=page.getByRole("switch",{name:"Rail"});await expect(rail).toHaveAttribute("aria-checked","true");await rail.click();await expect(rail).toHaveAttribute("aria-checked","false");
  await page.getByRole("textbox",{name:"Search hubs"}).fill("Georgia");
  await page.getByRole("button",{name:"Tbilisi Georgia"}).click();
  await expect(page.getByText("Tbilisi",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Globe",exact:true}).click();
  await expect(page.getByRole("button",{name:"Globe",exact:true})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Zoom in"}).click();
  await page.getByRole("button",{name:"Reset map view"}).click();
  await expect(page.getByRole("button",{name:"Region",exact:true})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Collapse layers"}).click();
  await expect(page.getByRole("textbox",{name:"Search hubs"})).not.toBeVisible();
  await page.getByRole("button",{name:"Expand layers"}).click();
  await expect(page.getByRole("textbox",{name:"Search hubs"})).toBeVisible();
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
