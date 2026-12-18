import {defineConfig,devices} from "@playwright/test";
const base=process.env.ATLAS_PAGES_BASE_PATH??"/atlas";
const port=process.env.ATLAS_PAGES_PORT??"4173";
const origin=`http://127.0.0.1:${port}`;
export default defineConfig({
  testDir:"./tests/pages",timeout:60_000,expect:{timeout:20_000},workers:1,forbidOnly:!!process.env.CI,
  use:{baseURL:origin,trace:"retain-on-failure",launchOptions:{args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}},
  projects:[{name:"chromium",use:{...devices["Desktop Chrome"]}},{name:"mobile",use:{...devices["Pixel 7"],defaultBrowserType:"chromium"}}],
  webServer:{command:"node scripts/serve-pages.mjs",url:origin+base+"/",reuseExistingServer:false,timeout:30_000},
});
