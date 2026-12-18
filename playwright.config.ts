import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: {timeout:20_000},
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    launchOptions: { args: ["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) },
  },
  projects: [{name:"chromium",use:{...devices["Desktop Chrome"]}},{name:"mobile",use:{...devices["Pixel 7"],defaultBrowserType:"chromium"}}],
  webServer:{command:"npm run start -- --hostname 127.0.0.1",url:"http://127.0.0.1:3000",reuseExistingServer:false,env:{ATLAS_DEPLOYMENT:"local",ATLAS_LOCAL_PORT:"3000",ATLAS_DB_PATH:join(tmpdir(),`atlas-e2e-${randomUUID()}.sqlite`)},timeout:60_000},
});
