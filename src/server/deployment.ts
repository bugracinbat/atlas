/** Runtime-only configuration. Public mode must never open a workspace database. */
export type Deployment={mode:"local"|"public";databasePath:string|null;port:number};
export function deployment(env:Record<string,string|undefined>=process.env):Deployment{
  const mode=env.ATLAS_DEPLOYMENT??"local";
  if(mode!=="local"&&mode!=="public")throw new Error("Invalid deployment mode.");
  const databasePath=env.ATLAS_DB_PATH?.trim()||null;
  if(mode==="public"&&databasePath)throw new Error("Public mode cannot enable workspace persistence.");
  const port=Number(env.ATLAS_LOCAL_PORT??env.PORT??3000);
  if(!Number.isInteger(port)||port<1||port>65535)throw new Error("Invalid local port.");
  if(databasePath===":memory:")throw new Error("A durable database path is required.");
  return {mode,databasePath,port};
}
/** Host allowlist mitigates browser DNS rebinding, not network-level authentication.
 * Bind local deployments to loopback; never forward them through a public proxy. */
export function localRequestOrigin(req:Request,port:number):string|null{
  const url=new URL(req.url),host=req.headers.get("host")??url.host;
  if(url.protocol!=="http:"&&url.protocol!=="https:")return null;
  const allowed=["localhost","127.0.0.1","[::1]"].map(name=>`${name}:${port}`);
  // Default HTTP/HTTPS ports can omit their explicit port in the browser's Host header.
  if(port===(url.protocol==="http:"?80:443))allowed.push("localhost","127.0.0.1","[::1]");
  if(!allowed.includes(host))return null;
  const site=req.headers.get("sec-fetch-site");
  if(site&&site!=="same-origin"&&site!=="none")return null;
  return new URL(`${url.protocol}//${host}`).origin;
}
