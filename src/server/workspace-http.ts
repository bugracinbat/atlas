import {createHash,randomBytes} from "node:crypto";
import {MAX_WORKSPACE_BYTES,validateWorkspace,workspaceName} from "../domain/workspace";
import {repository,WorkspaceError} from "./workspace-repository";
const COOKIE="atlas_workspace_session";
export function json(value:unknown,status=200,headers:HeadersInit={}):Response{return Response.json(value,{status,headers:{"Cache-Control":"no-store",...headers}});}
function owner(token:string){return createHash("sha256").update(token).digest("hex");}
function cookieToken(req:Request){const v=req.headers.get("cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);return v&&/^[a-f0-9]{64}$/.test(v)?v:null;}
function requireOwner(req:Request){const token=cookieToken(req);if(!token)throw new WorkspaceError(401,"Open saved workspaces first.");return owner(token);}
function requireOrigin(req:Request){
  const origin=req.headers.get("origin");
  // Next may normalize the internal URL to localhost even when the browser uses 127.0.0.1.
  // Use the direct Host header, not a client-supplied forwarded host.
  const url=new URL(req.url),host=req.headers.get("host")??url.host;
  if(!origin||origin!==`${url.protocol}//${host}`)throw new WorkspaceError(403,"Cross-origin mutations are not allowed.");
}
function enabled(){const db=repository();if(!db)throw new WorkspaceError(503,"Server persistence is disabled. Set ATLAS_DB_PATH for local development.");return db;}
function validId(id:string){if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id))throw new WorkspaceError(404,"Workspace not found.");return id;}
function revision(value:unknown){if(typeof value!=="number"||!Number.isSafeInteger(value)||value<1)throw new WorkspaceError(400,"A valid revision is required.");return value;}
async function body(req:Request):Promise<Record<string,unknown>>{
  if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))throw new WorkspaceError(415,"Use application/json.");
  const length=Number(req.headers.get("content-length")??0);if(length>MAX_WORKSPACE_BYTES)throw new WorkspaceError(413,"Workspace exceeds storage limit.");
  const reader=req.body?.getReader();if(!reader)throw new WorkspaceError(400,"A JSON body is required.");
  const decoder=new TextDecoder("utf-8",{fatal:true});let bytes=0,text="";
  try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_WORKSPACE_BYTES){await reader.cancel();throw new WorkspaceError(413,"Workspace exceeds storage limit.");}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();const result:unknown=JSON.parse(text);if(!result||typeof result!=="object"||Array.isArray(result))throw new Error("Invalid JSON.");return result as Record<string,unknown>;}catch(e){if(e instanceof WorkspaceError)throw e;throw new WorkspaceError(400,"Invalid JSON body.");}finally{reader.releaseLock();}
}
function payload(data:Record<string,unknown>){try{return {name:workspaceName(data.name),snapshot:validateWorkspace(data.snapshot)};}catch(e){throw new WorkspaceError(400,e instanceof Error?e.message:"Invalid workspace snapshot.");}}
async function handle(action:()=>Response|Promise<Response>){try{return await action();}catch(e){if(e instanceof WorkspaceError)return json({error:e.message},e.status);console.error("Workspace storage unavailable",e instanceof Error?e.name:"error");return json({error:"Workspace storage unavailable."},500);}}
export const listWorkspaces=(req:Request)=>handle(()=>{
  const db=enabled(),existing=cookieToken(req),token=existing??randomBytes(32).toString("hex");
  const headers:Record<string,string>=existing?{}:{"Set-Cookie":`${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${new URL(req.url).protocol==="https:"?"; Secure":""}`};
  return json({workspaces:db.list(owner(token))},200,headers);
});
export const createWorkspace=(req:Request)=>handle(async()=>{requireOrigin(req);const db=enabled(),user=requireOwner(req),data=payload(await body(req));return json(db.create(user,data.name,data.snapshot),201);});
export const readWorkspace=(req:Request,id:string)=>handle(()=>json(enabled().get(requireOwner(req),validId(id))));
export const updateWorkspace=(req:Request,id:string)=>handle(async()=>{requireOrigin(req);const db=enabled(),user=requireOwner(req),raw=await body(req),data=payload(raw);return json(db.update(user,validId(id),revision(raw.revision),data.name,data.snapshot));});
export const deleteWorkspace=(req:Request,id:string)=>handle(async()=>{requireOrigin(req);const db=enabled(),user=requireOwner(req),raw=await body(req);db.delete(user,validId(id),revision(raw.revision));return json({deleted:true});});
