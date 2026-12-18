import {deployment} from "./deployment";
import {DatabaseSync} from "node:sqlite";
import {randomUUID} from "node:crypto";
import {mkdirSync,existsSync,chmodSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {MAX_WORKSPACE_BYTES,validateWorkspace,workspaceName,type WorkspaceRecord,type WorkspaceSummary,type WorkspaceSnapshot} from "../domain/workspace";

export class WorkspaceError extends Error{constructor(public status:number,message:string){super(message);}}
type Row={id:string;name:string;revision:number;created_at:string;updated_at:string;snapshot:string};
const metadata=(r:Row):WorkspaceSummary=>({id:r.id,name:r.name,revision:r.revision,createdAt:r.created_at,updatedAt:r.updated_at});
export const STORAGE_SCHEMA=1;
export const migration1=`
CREATE TABLE workspaces (
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 80),
  revision INTEGER NOT NULL CHECK(revision >= 1), created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  snapshot TEXT NOT NULL CHECK(json_valid(snapshot))
) STRICT;
CREATE INDEX workspaces_owner_updated ON workspaces(owner, updated_at DESC, id);
PRAGMA user_version = 1;
`;
export interface WorkspaceRepository {
  ready():boolean;
  list(owner:string):WorkspaceSummary[];
  get(owner:string,id:string):WorkspaceRecord;
  create(owner:string,name:string,snapshot:WorkspaceSnapshot):WorkspaceRecord;
  update(owner:string,id:string,revision:number,name:string,snapshot:WorkspaceSnapshot):WorkspaceRecord;
  delete(owner:string,id:string,revision:number):void;
}
export class SqliteWorkspaceRepository implements WorkspaceRepository{
  private db:DatabaseSync;
  constructor(file:string){
    if(file!==":memory:"){const target=resolve(file);mkdirSync(dirname(target),{recursive:true,mode:0o700});const existed=existsSync(target);this.db=new DatabaseSync(target);if(!existed)chmodSync(target,0o600);}
    else this.db=new DatabaseSync(file);
    try{
      this.db.exec("PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;");
      this.transaction(()=>{const version=Number(this.db.prepare("PRAGMA user_version").get()?.user_version);if(version>STORAGE_SCHEMA)throw new Error("Unsupported database schema.");if(version===0)this.db.exec(migration1);});
    }catch(error){this.db.close();throw error;}
  }
  private transaction<T>(action:()=>T):T{this.db.exec("BEGIN IMMEDIATE");try{const result=action();this.db.exec("COMMIT");return result;}catch(e){this.db.exec("ROLLBACK");throw e;}}
  private encode(snapshot:WorkspaceSnapshot){const json=JSON.stringify(validateWorkspace(snapshot));if(Buffer.byteLength(json)>MAX_WORKSPACE_BYTES)throw new WorkspaceError(413,"Workspace exceeds storage limit.");return json;}
  private row(owner:string,id:string):Row{const row=this.db.prepare("SELECT * FROM workspaces WHERE owner = ? AND id = ?").get(owner,id) as Row|undefined;if(!row)throw new WorkspaceError(404,"Workspace not found.");return row;}
  list(owner:string):WorkspaceSummary[]{return (this.db.prepare("SELECT id,name,revision,created_at,updated_at FROM workspaces WHERE owner = ? ORDER BY updated_at DESC,id").all(owner) as Row[]).map(metadata);}
  get(owner:string,id:string):WorkspaceRecord{const row=this.row(owner,id);return {...metadata(row),snapshot:validateWorkspace(JSON.parse(row.snapshot))};}
  create(owner:string,name:string,snapshot:WorkspaceSnapshot):WorkspaceRecord{
    const raw=this.encode(snapshot),label=workspaceName(name),id=randomUUID(),now=new Date().toISOString();
    return this.transaction(()=>{
      const count=Number(this.db.prepare("SELECT count(*) AS n FROM workspaces WHERE owner=?").get(owner)?.n),total=Number(this.db.prepare("SELECT count(*) AS n FROM workspaces").get()?.n);
      if(count>=20||total>=200)throw new WorkspaceError(409,"Workspace storage limit reached. Delete an existing workspace.");
      this.db.prepare("INSERT INTO workspaces (id,owner,name,revision,created_at,updated_at,snapshot) VALUES (?,?,?,1,?,?,?)").run(id,owner,label,now,now,raw);
      return this.get(owner,id);
    });
  }
  update(owner:string,id:string,revision:number,name:string,snapshot:WorkspaceSnapshot):WorkspaceRecord{
    const raw=this.encode(snapshot),label=workspaceName(name);
    return this.transaction(()=>{const previous=this.row(owner,id);if(previous.revision!==revision)throw new WorkspaceError(409,"Workspace changed elsewhere. Reload before saving.");
      this.db.prepare("UPDATE workspaces SET name=?,snapshot=?,revision=revision+1,updated_at=? WHERE owner=? AND id=? AND revision=?").run(label,raw,new Date().toISOString(),owner,id,revision);
      return this.get(owner,id);
    });
  }
  delete(owner:string,id:string,revision:number):void{this.transaction(()=>{const row=this.row(owner,id);if(row.revision!==revision)throw new WorkspaceError(409,"Workspace changed elsewhere. Reload before deleting.");this.db.prepare("DELETE FROM workspaces WHERE owner=? AND id=? AND revision=?").run(owner,id,revision);});}
  ready(){this.db.prepare("SELECT id,revision FROM workspaces LIMIT 1").get();return Number(this.db.prepare("PRAGMA user_version").get()?.user_version)===STORAGE_SCHEMA;}
  close(){this.db.close();}
}
let singleton:{path:string;database:SqliteWorkspaceRepository}|undefined;
export function repository():WorkspaceRepository|null{
  const path=deployment().databasePath;if(!path)return null;
  if(!singleton||singleton.path!==path){singleton?.database.close();singleton=undefined;singleton={path,database:new SqliteWorkspaceRepository(path)};}
  return singleton.database;
}
