import {analyzeNetwork,type NetworkRequest,type NetworkWorkerResponse} from "../domain/network-analysis";
self.addEventListener("message",(event:MessageEvent<NetworkRequest>)=>{
  let response:NetworkWorkerResponse;
  try{response={ok:true,result:analyzeNetwork(event.data)};}
  catch{response={ok:false,error:"Network computation failed."};}
  self.postMessage(response);
});
