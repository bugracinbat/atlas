import {buildNetwork,omitHypothetical,shortestPath,summarizeNetwork,type NetworkScope,type NetworkEvidence} from "./network";
import type {Asset} from "./assets";

export type NetworkRequest={assets:readonly Asset[];scope:NetworkScope;evidence:NetworkEvidence;origin:string;destination:string;omission:string};
export const WORKER_POSITION_THRESHOLD=256;
/** Count positions without constructing edges; small catalog queries avoid worker startup overhead. */
export function preferNetworkWorker(assets:readonly Asset[]):boolean{
  let count=0;
  for(const asset of assets)if(asset.geometry.type==="LineString"&&(count+=asset.geometry.coordinates.length)>=WORKER_POSITION_THRESHOLD)return true;
  return false;
}
export function analyzeNetwork(request:NetworkRequest){
  const graph=buildNetwork(request.assets,request.scope,request.evidence);
  const summary=summarizeNetwork(graph);
  const origin=graph.adjacency.has(request.origin)?request.origin:graph.nodes[0]?.id??"";
  const destination=graph.adjacency.has(request.destination)?request.destination:graph.nodes.findLast(node=>node.id!==origin)?.id??origin;
  const omission=graph.edges.some(edge=>edge.assetId===request.omission&&edge.status==="hypothetical")?request.omission:"";
  const experiment=omitHypothetical(graph,omission);
  const scenarioSummary=experiment===graph?summary:summarizeNetwork(experiment);
  const baselinePath=shortestPath(graph,origin,destination);
  const activePath=experiment===graph?baselinePath:shortestPath(experiment,origin,destination);
  return {graph,summary,origin,destination,omission,scenarioSummary,baselinePath,activePath};
}
export type NetworkAnalysis=ReturnType<typeof analyzeNetwork>;
export type NetworkWorkerResponse={ok:true;result:NetworkAnalysis}|{ok:false;error:string};
export const emptyNetwork=analyzeNetwork({assets:[],scope:"transport",evidence:"hypothetical",origin:"",destination:"",omission:""});
