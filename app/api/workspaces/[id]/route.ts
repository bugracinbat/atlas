import {readWorkspace,updateWorkspace,deleteWorkspace} from "@/src/server/workspace-http";
export const runtime="nodejs";
export const dynamic="force-dynamic";
type Context={params:Promise<{id:string}>};
export async function GET(req:Request,c:Context){return readWorkspace(req,(await c.params).id);}
export async function PUT(req:Request,c:Context){return updateWorkspace(req,(await c.params).id);}
export async function DELETE(req:Request,c:Context){return deleteWorkspace(req,(await c.params).id);}
