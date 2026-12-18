import {distanceKm,type Asset} from "./assets";
import type {Coordinates} from "./scenario";

export const NETWORK_VERSION="atlas-network/1.0.0" as const;
export type NetworkScope="transport"|"rail"|"maritime"|"energy";
export type NetworkEvidence="hypothetical"|"mixed";
export type GraphNode={id:string;label:string;coordinates:Coordinates};
export type GraphEdge={id:string;assetId:string;assetName:string;category:Asset["category"];status:Asset["status"];from:string;to:string;lengthKm:number};
export type NetworkGraph={nodes:readonly GraphNode[];edges:readonly GraphEdge[];adjacency:ReadonlyMap<string,readonly GraphEdge[]>};
export type NetworkSummary={nodes:number;edges:number;components:number;largestComponent:number;isolated:number;connectedPairs:number;cycleRank:number;bridges:number;degrees:{node:GraphNode;neighbors:number;centrality:number}[]};
export type NetworkPath={nodes:GraphNode[];edges:GraphEdge[];distanceKm:number};
export type PathSegment={from:Coordinates;to:Coordinates};
export const coordinateId=([lon,lat]:Coordinates)=>`${lon},${lat}`;
function inScope(asset:Asset,scope:NetworkScope){return scope==="transport"?asset.category==="rail"||asset.category==="maritime":asset.category===scope;}
function assemble(nodes:readonly GraphNode[],edges:readonly GraphEdge[]):NetworkGraph{
  const adjacency=new Map(nodes.map(node=>[node.id,[] as GraphEdge[]]));
  for(const e of edges){adjacency.get(e.from)!.push(e);adjacency.get(e.to)!.push(e);}
  return {nodes,edges,adjacency};
}
/** Exact authored vertex identity. No proximity snapping, geometric crossing inference or point-only nodes. */
export function buildNetwork(assets:readonly Asset[],scope:NetworkScope,evidence:NetworkEvidence):NetworkGraph{
  const nodes=new Map<string,GraphNode>(),edges:GraphEdge[]=[];
  const names=new Map<string,string>();
  for(const asset of assets)if(asset.status==="reference"&&asset.geometry.type==="Point")names.set(coordinateId(asset.geometry.coordinates),asset.name);
  function vertex(coordinates:Coordinates){
    const id=coordinateId(coordinates);
    if(!nodes.has(id))nodes.set(id,{id,label:names.get(id)??id,coordinates:[...coordinates]});
    return id;
  }
  for(const asset of [...assets].sort((a,b)=>a.id.localeCompare(b.id,"en"))){
    if(asset.geometry.type!=="LineString"||!inScope(asset,scope)||asset.id.startsWith("draft-"))continue;
    if(asset.status!=="hypothetical"&&(evidence!=="mixed"||asset.status!=="sourced"||asset.source.kind!=="curated"))continue;
    const coordinates=asset.geometry.coordinates;
    for(let i=1;i<coordinates.length;i++){
      const from=coordinates[i-1],to=coordinates[i],lengthKm=distanceKm(from,to);
      if(!Number.isFinite(lengthKm)||lengthKm<=1e-8)continue;
      edges.push({id:`${asset.id}:${i-1}`,assetId:asset.id,assetName:asset.name,category:asset.category,status:asset.status,from:vertex(from),to:vertex(to),lengthKm});
    }
  }
  return assemble([...nodes.values()].sort((a,b)=>a.id.localeCompare(b.id,"en")),edges);
}
const opposite=(edge:GraphEdge,node:string)=>edge.from===node?edge.to:edge.from;
/** Remove only a hypothetical asset, retaining its nodes as the baseline comparison population. */
export function omitHypothetical(graph:NetworkGraph,assetId:string):NetworkGraph{
  if(!assetId)return graph;
  if(!graph.edges.some(e=>e.assetId===assetId&&e.status==="hypothetical")||graph.edges.some(e=>e.assetId===assetId&&e.status!=="hypothetical"))return graph;
  return assemble(graph.nodes,graph.edges.filter(e=>e.assetId!==assetId));
}
export function summarizeNetwork(graph:NetworkGraph):NetworkSummary{
  const visited=new Set<string>();
  let components=0,largestComponent=0,connectedPairs=0,isolated=0;
  for(const node of graph.nodes){
    if(visited.has(node.id))continue;
    components++;let size=0;const stack=[node.id];visited.add(node.id);
    while(stack.length){const id=stack.pop()!;size++;for(const e of graph.adjacency.get(id)??[]){const next=opposite(e,id);if(!visited.has(next)){visited.add(next);stack.push(next);}}}
    largestComponent=Math.max(largestComponent,size);connectedPairs+=size*(size-1)/2;if(size===1)isolated++;
  }
  // Iterative low-link DFS; skip parent EDGE, not parent vertex, to handle parallel edges.
  const discovery=new Map<string,number>(),low=new Map<string,number>();let clock=0,bridges=0;
  type Frame={id:string;parent:string|null;parentEdge:string|null;index:number};
  for(const node of graph.nodes){
    if(discovery.has(node.id))continue;
    discovery.set(node.id,++clock);low.set(node.id,clock);
    const stack:Frame[]=[{id:node.id,parent:null,parentEdge:null,index:0}];
    while(stack.length){
      const frame=stack.at(-1)!,adj=graph.adjacency.get(frame.id)??[];
      if(frame.index===adj.length){
        stack.pop();
        if(frame.parent!==null){low.set(frame.parent,Math.min(low.get(frame.parent)!,low.get(frame.id)!));if(low.get(frame.id)!>discovery.get(frame.parent)!)bridges++;}
        continue;
      }
      const edge=adj[frame.index++];if(edge.id===frame.parentEdge)continue;
      const next=opposite(edge,frame.id);
      if(!discovery.has(next)){discovery.set(next,++clock);low.set(next,clock);stack.push({id:next,parent:frame.id,parentEdge:edge.id,index:0});}
      else low.set(frame.id,Math.min(low.get(frame.id)!,discovery.get(next)!));
    }
  }
  const degrees=graph.nodes.map(node=>{const neighbors=new Set((graph.adjacency.get(node.id)??[]).map(e=>opposite(e,node.id))).size;return {node,neighbors,centrality:graph.nodes.length>1?neighbors/(graph.nodes.length-1):0};}).sort((a,b)=>b.neighbors-a.neighbors||a.node.id.localeCompare(b.node.id,"en"));
  return {nodes:graph.nodes.length,edges:graph.edges.length,components,largestComponent,isolated,connectedPairs,cycleRank:graph.edges.length-graph.nodes.length+components,bridges,degrees};
}
type QueueEntry={id:string;cost:number};
const before=(a:QueueEntry,b:QueueEntry)=>a.cost<b.cost||(a.cost===b.cost&&a.id<b.id);
class MinHeap{
  private values:QueueEntry[]=[];
  push(value:QueueEntry){const a=this.values;a.push(value);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(!before(a[i],a[p]))break;[a[i],a[p]]=[a[p],a[i]];i=p;}}
  pop(){const a=this.values;if(!a.length)return undefined;const root=a[0],last=a.pop()!;if(a.length){a[0]=last;let i=0;for(;;){let child=i*2+1;if(child>=a.length)break;if(child+1<a.length&&before(a[child+1],a[child]))child++;if(!before(a[child],a[i]))break;[a[i],a[child]]=[a[child],a[i]];i=child;}}return root;}
}
/** Dijkstra on nonnegative spherical segment length; parallel edges remain distinct. */
export function shortestPath(graph:NetworkGraph,origin:string,destination:string):NetworkPath|null{
  const byId=new Map(graph.nodes.map(n=>[n.id,n]));
  if(!byId.has(origin)||!byId.has(destination))return null;
  const distances=new Map<string,number>([[origin,0]]),prev=new Map<string,{node:string;edge:GraphEdge}>(),queue=new MinHeap();
  queue.push({id:origin,cost:0});
  for(let current=queue.pop();current;current=queue.pop()){
    if(current.cost!==distances.get(current.id))continue;
    if(current.id===destination){
      const nodes=[byId.get(destination)!],edges:GraphEdge[]=[];
      for(let id=destination;id!==origin;){const step=prev.get(id)!;edges.push(step.edge);nodes.push(byId.get(step.node)!);id=step.node;}
      return {nodes:nodes.reverse(),edges:edges.reverse(),distanceKm:current.cost};
    }
    for(const edge of graph.adjacency.get(current.id)??[]){
      const id=opposite(edge,current.id),cost=current.cost+edge.lengthKm;
      if(cost<(distances.get(id)??Infinity)){distances.set(id,cost);prev.set(id,{node:current.id,edge});queue.push({id,cost});}
    }
  }
  return null;
}
export function pathSegments(path:NetworkPath|null):PathSegment[]{
  return path?path.nodes.slice(1).map((node,i)=>({from:path.nodes[i].coordinates,to:node.coordinates})):[];
}
