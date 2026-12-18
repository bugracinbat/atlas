import {initialWorkspace,validateWorkspace,type WorkspaceSnapshot} from "./workspace";
import {emptyCorridor,validateCorridor,waypointDraft} from "./corridors";
import {hubs} from "./scenario";
import {defaultDraft,parseSimulationDraft,sourceFromCorridor,runSimulation,MODEL_VERSION} from "./simulation";
import {captureScenario,presetScenario} from "./comparison";
import {coordinateId} from "./network";

/** Bundled synthetic fixture: no claims about a real project, demand, costs or opening date. */
export const DEMO_NAME="Illustrative Aktau–Tashkent link";
export function createFlagshipDemo():WorkspaceSnapshot{
  const aktau=hubs.find(h=>h.id==="aktau")!,tashkent=hubs.find(h=>h.id==="tashkent")!;
  const corridor=validateCorridor({...emptyCorridor(),name:DEMO_NAME,category:"rail",waypoints:[waypointDraft(aktau.coordinates),waypointDraft(tashkent.coordinates)],capacity:"12",utilization:"75",notes:"Fictional direct schematic rail connection for a reproducible connectivity and financial experiment. Not a real alignment, cost estimate or construction plan."},"scenario-corridor-1");
  const inputs=parseSimulationDraft({...defaultDraft,capacity:"12",utilization:"75",capexPerKm:"1.5",serviceFee:"45",variableOpex:"12",annualFixedOpex:"25",discountRate:"8",horizonYears:"20"},sourceFromCorridor(corridor),"Mt/year");
  const baseline=captureScenario("baseline","Illustrative baseline",runSimulation(inputs));
  const toStored=(s:typeof baseline)=>({id:s.id,name:s.name,inputs:s.result.inputs});
  const snapshot=initialWorkspace();
  return validateWorkspace({...snapshot,
    corridors:[corridor],
    schedules:{[corridor.id]:{planned:2027,construction:2030,operation:2035}},
    settings:{...snapshot.settings,temporalMode:"scenario",year:2035,selectedId:corridor.id,networkOrigin:coordinateId(aktau.coordinates),networkDestination:coordinateId(tashkent.coordinates),networkHighlight:true,model:{capacity:12,utilization:75}},
    analysis:{modelVersion:MODEL_VERSION,lastRun:inputs,baseline:toStored(baseline),alternatives:[toStored(presetScenario(baseline,"optimistic",20,"alternative-1")),toStored(presetScenario(baseline,"pessimistic",20,"alternative-2"))],percent:20}
  });
}
