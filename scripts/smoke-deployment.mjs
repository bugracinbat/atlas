import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createServer} from "node:net";
import http from "node:http";
import {once} from "node:events";
import {mkdtempSync,existsSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function freePort(){const server=createServer();server.listen(0,"127.0.0.1");await once(server,"listening");const port=server.address().port;await new Promise(resolve=>server.close(resolve));return port;}
async function smoke(name,env,inspect){
  const port=await freePort(),base=`http://127.0.0.1:${port}`;
  const child=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port",String(port)],{env:{...process.env,...env,PORT:String(port),ATLAS_LOCAL_PORT:String(port)},stdio:["ignore","pipe","pipe"]});
  let logs="";for(const stream of [child.stdout,child.stderr])stream.on("data",data=>{logs=(logs+data.toString()).slice(-4000);});
  const done=once(child,"exit");
  try{
    let health;
    for(let i=0;i<60;i++){if(child.exitCode!==null)throw new Error(logs);try{health=await fetch(base+"/api/health",{signal:AbortSignal.timeout(1000)});if(health.ok)break;}catch{}await delay(250);}
    assert.equal(health?.status,200);assert.deepEqual(await health.json(),{status:"ok"});
    await inspect(base);
    console.log(`PASS ${name}`);
  }finally{
    child.kill("SIGTERM");const kill=setTimeout(()=>child.kill("SIGKILL"),3000);await done;clearTimeout(kill);
  }
}
const dir=mkdtempSync(join(tmpdir(),"atlas-deploy-smoke-")),db=join(dir,"must-not-exist.sqlite");
try{
  await smoke("public demo without storage",{ATLAS_DEPLOYMENT:"public",ATLAS_DB_PATH:""},async base=>{
    const ready=await fetch(base+"/api/ready");assert.equal(ready.status,200);assert.deepEqual(await ready.json(),{status:"ready",mode:"public",storage:"disabled"});
    const storage=await fetch(base+"/api/workspaces");assert.equal(storage.status,503);assert.equal(storage.headers.get("set-cookie"),null);
    const page=await fetch(base);assert.equal(page.status,200);assert.match(page.headers.get("content-security-policy"),/frame-ancestors 'none'/);
  });
  await smoke("public demo refuses database misconfiguration",{ATLAS_DEPLOYMENT:"public",ATLAS_DB_PATH:db},async base=>{
    const ready=await fetch(base+"/api/ready");assert.equal(ready.status,503);assert.deepEqual(await ready.json(),{status:"unready"});
    const storage=await fetch(base+"/api/workspaces");assert.equal(storage.status,503);assert.equal(storage.headers.get("set-cookie"),null);assert.equal(existsSync(db),false);
  });
  await smoke("local persistence opens only on allowed origin",{ATLAS_DEPLOYMENT:"local",ATLAS_DB_PATH:db},async base=>{
    const ready=await fetch(base+"/api/ready");assert.equal(ready.status,200);assert.deepEqual(await ready.json(),{status:"ready",mode:"local",storage:"enabled"});
    const rejected=await new Promise((resolve,reject)=>{const req=http.get(base+"/api/workspaces",{headers:{Host:"untrusted.example"}},response=>{response.resume();resolve(response.statusCode);});req.on("error",reject);});assert.equal(rejected,403);
    const storage=await fetch(base+"/api/workspaces");assert.equal(storage.status,200);assert.match(storage.headers.get("set-cookie"),/HttpOnly; SameSite=Strict/);assert.equal(existsSync(db),true);
  });
}finally{rmSync(dir,{recursive:true,force:true});}
