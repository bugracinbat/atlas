import {randomUUID} from "node:crypto";
import {deployment} from "./deployment";
import {repository} from "./workspace-repository";
export function operationLog(event:{operation:string;status:number;requestId:string;durationMs:number}){
  // Built-in names/IDs/status only: no payload, cookie, owner hash, path, IP or error stack.
  const record=JSON.stringify({timestamp:new Date().toISOString(),event:"workspace_request",...event});
  if(event.status>=500)console.error(record);else console.info(record);
}
export function requestId(){return randomUUID();}
export function live(){return Response.json({status:"ok"},{headers:{"Cache-Control":"no-store"}});}
export function ready(){
  const headers={"Cache-Control":"no-store"};
  try{
    const config=deployment();
    if(config.databasePath){const db=repository();if(!db||!db.ready())throw new Error("Storage unavailable.");}
    return Response.json({status:"ready",mode:config.mode,storage:config.databasePath?"enabled":"disabled"},{headers});
  }catch{return Response.json({status:"unready"},{status:503,headers});}
}
