/** Bounded, process-local fixed windows; no untrusted IP/forwarded-header keys. */
export class WindowLimiter{
  private windows=new Map<string,{used:number;expires:number}>();
  constructor(private readonly durationMs:number,private readonly maxKeys:number,private readonly now:()=>number=Date.now){}
  take(key:string,limit:number):{allowed:boolean;retryAfter:number}{
    const now=this.now();
    let current=this.windows.get(key);
    if(!current||current.expires<=now){
      if(this.windows.size>=this.maxKeys){for(const [id,entry] of this.windows)if(entry.expires<=now)this.windows.delete(id);}
      if(!this.windows.has(key)&&this.windows.size>=this.maxKeys)return {allowed:false,retryAfter:Math.ceil(this.durationMs/1000)};
      current={used:0,expires:now+this.durationMs};this.windows.set(key,current);
    }
    const retryAfter=Math.max(1,Math.ceil((current.expires-now)/1000));
    if(current.used>=limit)return {allowed:false,retryAfter};
    current.used++;return {allowed:true,retryAfter};
  }
}
const limiter=new WindowLimiter(60_000,2048);
export function workspaceBudget(owner:string|null,mutation:boolean){
  const global=limiter.take("global",240);
  if(!global.allowed)return global;
  if(!owner)return limiter.take("anonymous",60);
  const session=limiter.take("session:"+owner,60);
  if(!session.allowed)return session;
  return mutation?limiter.take("mutation:"+owner,20):session;
}
