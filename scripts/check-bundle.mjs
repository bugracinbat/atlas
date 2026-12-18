import {readFileSync} from "node:fs";
import {join} from "node:path";
import {gzipSync} from "node:zlib";

// Initial route scripts only, including shared runtime; excludes lazy Globe and worker chunks.
const manifest=JSON.parse(readFileSync(".next/app-build-manifest.json","utf8"));
const files=[...new Set(manifest.pages["/page"])].filter(file=>file.endsWith(".js"));
if(!files.length)throw new Error("Initial route JavaScript manifest is empty.");
const bytes=files.reduce((sum,file)=>sum+gzipSync(readFileSync(join(".next",file))).length,0);
const baseline=201988,limit=220*1024;
console.log(`Initial route JS (gzip): ${bytes} bytes; Phase 12 baseline: ${baseline}; budget: ${limit}; delta: ${bytes-baseline}.`);
if(bytes>limit){console.error("ATLAS initial JavaScript budget exceeded.");process.exitCode=1;}
