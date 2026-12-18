import {afterEach,describe,expect,it,vi} from "vitest";
import {mkdtempSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {deployment,localRequestOrigin} from "../src/server/deployment";
import {WindowLimiter} from "../src/server/rate-limit";
import {live,ready,operationLog} from "../src/server/operations";
import {createWorkspace,listWorkspaces} from "../src/server/workspace-http";
const env={...process.env},dirs:string[]=[];
afterEach(()=>{for(const key of ["ATLAS_DEPLOYMENT","ATLAS_DB_PATH","ATLAS_LOCAL_PORT","PORT"])if(env[key]===undefined)delete process.env[key];else process.env[key]=env[key];for(const d of dirs.splice(0))rmSync(d,{recursive:true,force:true});vi.restoreAllMocks();vi.useRealTimers();});
function enableLocal(){const dir=mkdtempSync(join(tmpdir(),"atlas-production-"));dirs.push(dir);process.env.ATLAS_DEPLOYMENT="local";process.env.ATLAS_DB_PATH=join(dir,"db.sqlite");process.env.ATLAS_LOCAL_PORT="3000";}
const url="http://localhost:3000/api/workspaces";
const request=(headers:HeadersInit={})=>new Request(url,{headers});
describe("deployment guard",()=>{
  it("validates public mode, local port and durable path",()=>{
    expect(deployment({ATLAS_DEPLOYMENT:"public"})).toEqual({mode:"public",databasePath:null,port:3000});
    expect(()=>deployment({ATLAS_DEPLOYMENT:"public",ATLAS_DB_PATH:"/private/db"})).toThrow(/cannot enable/);
    expect(()=>deployment({ATLAS_DEPLOYMENT:"unknown"})).toThrow();
    expect(()=>deployment({ATLAS_LOCAL_PORT:"0"})).toThrow();
    expect(()=>deployment({ATLAS_DB_PATH:":memory:"})).toThrow();
  });
  it("accepts only direct loopback hosts and same-origin fetch metadata",()=>{
    expect(localRequestOrigin(request({host:"127.0.0.1:3000","sec-fetch-site":"same-origin"}),3000)).toBe("http://127.0.0.1:3000");
    expect(localRequestOrigin(request({host:"[::1]:3000"}),3000)).toBe("http://[::1]:3000");
    expect(localRequestOrigin(request({host:"evil.test:3000","x-forwarded-host":"localhost:3000"}),3000)).toBeNull();
    expect(localRequestOrigin(request({host:"localhost:3001"}),3000)).toBeNull();
    expect(localRequestOrigin(request({"sec-fetch-site":"cross-site"}),3000)).toBeNull();
  });
  it("readiness refuses public persistence without opening the database; liveness remains independent",async()=>{
    process.env.ATLAS_DEPLOYMENT="public";delete process.env.ATLAS_DB_PATH;
    expect(await ready().json()).toEqual({status:"ready",mode:"public",storage:"disabled"});
    process.env.ATLAS_DB_PATH="/private/never-open";
    expect(ready().status).toBe(503);expect(live().status).toBe(200);
    const result=await listWorkspaces(request());expect(result.status).toBe(503);expect(result.headers.has("set-cookie")).toBe(false);
    expect(JSON.stringify(await result.json())).not.toContain("/private");
  });
  it("local readiness detects unavailable schema or file and exposes no paths",async()=>{
    enableLocal();expect(await ready().json()).toEqual({status:"ready",mode:"local",storage:"enabled"});
    process.env.ATLAS_DB_PATH=dirs[0];expect(ready().status).toBe(503);expect(await ready().json()).toEqual({status:"unready"});
  });
});
describe("request budgets",()=>{
  it("enforces bounded windows and releases expired keys",()=>{
    let time=0;const rate=new WindowLimiter(60000,2,()=>time);
    expect(rate.take("one",2).allowed).toBe(true);expect(rate.take("one",2).allowed).toBe(true);
    expect(rate.take("one",2)).toEqual({allowed:false,retryAfter:60});
    expect(rate.take("two",2).allowed).toBe(true);expect(rate.take("three",2).allowed).toBe(false);
    time=61000;expect(rate.take("three",2).allowed).toBe(true);expect(rate.take("one",2).allowed).toBe(true);
  });
  it("rejects hostile hosts even for reads and returns 429 with a request ID",async()=>{
    enableLocal();
    expect((await listWorkspaces(request({host:"remote.invalid:3000"}))).status).toBe(403);
    expect((await listWorkspaces(request({"sec-fetch-site":"cross-site"}))).status).toBe(403);
    const cookie="atlas_workspace_session="+"a".repeat(64);
    for(let i=0;i<60;i++)expect((await listWorkspaces(request({cookie}))).status).toBe(200);
    const limited=await listWorkspaces(request({cookie}));expect(limited.status).toBe(429);expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);expect(limited.headers.get("x-request-id")).toMatch(/^[a-f0-9-]{36}$/);
  });
  it("rejects malformed content types and slow streaming bodies",async()=>{
    enableLocal();const headers={cookie:"atlas_workspace_session="+"b".repeat(64),origin:"http://localhost:3000","content-type":"application/json"};
    expect((await createWorkspace(new Request(url,{method:"POST",headers:{...headers,"content-type":"application/jsonx"},body:"{}"}))).status).toBe(415);
    vi.useFakeTimers();
    const stream=new ReadableStream<Uint8Array>({start(controller){controller.enqueue(new TextEncoder().encode("{"));}});
    const init={method:"POST",headers,body:stream,duplex:"half"} as RequestInit;
    const result=createWorkspace(new Request(url,init));await vi.advanceTimersByTimeAsync(5100);
    expect((await result).status).toBe(408);
  });
  it("logs only controlled metadata, never workspace contents",()=>{
    const log=vi.spyOn(console,"info").mockImplementation(()=>undefined);operationLog({operation:"create",status:201,requestId:"test-id",durationMs:2});
    const parsed=JSON.parse(log.mock.calls[0][0]);expect(Object.keys(parsed).sort()).toEqual(["durationMs","event","operation","requestId","status","timestamp"]);
  });
});
