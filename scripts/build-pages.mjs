import {cpSync,existsSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {spawnSync} from "node:child_process";

// Stage only the client application; never move or rewrite original API routes.
const root=process.cwd();
const basePath=process.env.ATLAS_PAGES_BASE_PATH??"/atlas";
if(!/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+$/.test(basePath)&&basePath!=="")throw new Error("Invalid Pages base path");
const stage=mkdtempSync(join(tmpdir(),"atlas-pages-"));
try{
  for(const file of ["app","src","public","package.json","package-lock.json","tsconfig.json","next.config.ts","eslint.config.mjs"]){
    cpSync(join(root,file),join(stage,file),{recursive:true,filter:src=>src!==join(root,"app","api")&&src!==join(root,"src","server")});
  }
  symlinkSync(resolve(root,"node_modules"),join(stage,"node_modules"),"junction");
  const result=spawnSync(process.execPath,[join(stage,"node_modules","next","dist","bin","next"),"build"],{
    cwd:stage,stdio:"inherit",env:{...process.env,ATLAS_STATIC_DEMO:"1",NEXT_PUBLIC_ATLAS_STATIC_DEMO:"1",NEXT_PUBLIC_ATLAS_BASE_PATH:basePath,ATLAS_DB_PATH:"",ATLAS_DEPLOYMENT:"public",NEXT_TELEMETRY_DISABLED:"1"}
  });
  if(result.error)throw result.error;
  if(result.status!==0)throw new Error("Static demo build failed");
  const output=join(stage,"out");
  if(!existsSync(join(output,"index.html"))||existsSync(join(output,"api")))throw new Error("Invalid static export");
  writeFileSync(join(output,".nojekyll"),"");
  const destination=join(root,"out");
  rmSync(destination,{recursive:true,force:true});
  cpSync(output,destination,{recursive:true});
  console.log("Static Pages build ready: out/");
}finally{rmSync(stage,{recursive:true,force:true});}
