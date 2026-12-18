import {listWorkspaces,createWorkspace} from "@/src/server/workspace-http";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const GET=listWorkspaces;
export const POST=createWorkspace;
