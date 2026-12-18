import {describe,expect,it} from "vitest";
import {captureScenario,compareScenarios,compatibilityReason,exportComparison,metricDeltas,presetScenario,sensitivityAnalysis,COMPARISON_VERSION,type SensitivityPercent} from "../src/domain/comparison";
import {defaultDraft,exampleSource,parseSimulationDraft,runSimulation,type SimulationResult} from "../src/domain/simulation";
const seed=()=>runSimulation(parseSimulationDraft(defaultDraft,exampleSource,"Mt/year"));
const base=()=>captureScenario("base","Baseline",seed());

describe("versioned scenario comparison",()=>{
  it("detaches the baseline and recalculates from the input, never trusting stale computed values",()=>{
    const run=seed(),captured=captureScenario("base","  Baseline  ",{...run,netPresentValue:999});
    expect(captured.name).toBe("Baseline");
    expect(captured.result.netPresentValue).toBe(run.netPresentValue);
    run.inputs.source.name="Edited";run.inputs.capacity=99;
    expect(captured.result.inputs.source.name).toBe(exampleSource.name);expect(captured.result.inputs.capacity).toBe(10);
  });
  it("requires supported model version and unique valid scenario captions",()=>{
    expect(()=>captureScenario("base"," ",seed())).toThrow(/scenario name/);
    expect(()=>captureScenario("base","bad\nname",seed())).toThrow();
    expect(()=>captureScenario("base","Baseline",{...seed(),modelVersion:"future"} as unknown as SimulationResult)).toThrow(/versions/);
    expect(()=>compareScenarios(base(),[captureScenario("base","Different",seed())],20)).toThrow(/unique/);
    expect(()=>compareScenarios(base(),[captureScenario("a","baseline",seed())],20)).toThrow(/unique/);
  });
  it("checks same corridor identity, geometry length, category, finite unit and matching horizon",()=>{
    const a=base().result.inputs;
    expect(compatibilityReason(a,{...a,source:{...a.source,lengthKm:1001}})).toMatch(/length/);
    expect(compatibilityReason(a,{...a,source:{...a.source,id:"other"}})).toMatch(/corridor/);
    expect(compatibilityReason(a,{...a,unit:"bcm/year"})).toMatch(/capacity unit/);
    expect(compatibilityReason(a,{...a,horizonYears:15})).toMatch(/horizon/);
    expect(compatibilityReason(a,{...a,discountRate:10})).toBeNull();
    const other=captureScenario("a","Other horizon",runSimulation({...a,horizonYears:15}));
    expect(()=>compareScenarios(base(),[other],20)).toThrow(/horizon/);
  });
  it("generates transparent bundled variants without changing baseline, capacity, rates or horizon",()=>{
    const b=base(),optimistic=presetScenario(b,"optimistic",20,"optim"),pessimistic=presetScenario(b,"pessimistic",20,"pess");
    const {inputs}=optimistic.result;
    expect(inputs.utilization).toBe(96);expect(inputs.serviceFee).toBe(48);expect(inputs.capexPerKm).toBe(1.6);expect(inputs.annualFixedOpex).toBe(20);expect(inputs.variableOpex).toBeCloseTo(9.6);
    expect(pessimistic.result.inputs.utilization).toBe(64);expect(pessimistic.result.inputs.serviceFee).toBe(32);
    expect(inputs.capacity).toBe(10);expect(inputs.discountRate).toBe(8);expect(inputs.horizonYears).toBe(20);
    expect(b.result.inputs.utilization).toBe(80);
    expect(optimistic.result.netPresentValue).toBeGreaterThan(b.result.netPresentValue);expect(pessimistic.result.netPresentValue).toBeLessThan(b.result.netPresentValue);
  });
  it("clamps actual preset and sensitivity values at domain bounds",()=>{
    const b=captureScenario("base","High utilization",runSimulation({...seed().inputs,utilization:100}));
    expect(presetScenario(b,"optimistic",50,"opt").result.inputs.utilization).toBe(100);
    const row=sensitivityAnalysis(b.result,50).find(r=>r.field==="utilization")!;
    expect(row.lowValue).toBe(50);expect(row.highValue).toBe(100);expect(row.highDelta).toBe(0);expect(row.bounded).toBe(true);
  });
  it("calculates signed absolute deltas, with null when either payback is not reached",()=>{
    const r=seed(),altered=runSimulation({...r.inputs,serviceFee:0});
    const d=metricDeltas(r,altered);
    expect(d.netPresentValue).toBeCloseTo(altered.netPresentValue-r.netPresentValue);
    expect(d.annualOperatingCashFlow).toBe(-320);
    expect(d.undiscountedPaybackYears).toBeNull();expect(d.initialCapex).toBe(0);
  });
  it("varies only one assumption per row, ranks by maximum absolute NPV effect and labels units",()=>{
    const r=seed(),rows=sensitivityAnalysis(r,20);
    expect(rows).toHaveLength(7);
    const fee=rows.find(row=>row.field==="serviceFee")!;
    expect(fee.lowValue).toBe(32);expect(fee.highValue).toBe(48);expect(fee.unit).toBe("USD/tonne");
    expect(fee.lowNpv).toBe(runSimulation({...r.inputs,serviceFee:32}).netPresentValue);
    expect(fee.highDelta).toBeCloseTo(runSimulation({...r.inputs,serviceFee:48}).netPresentValue-r.netPresentValue);
    const magnitudes=rows.map(row=>Math.max(Math.abs(row.lowDelta),Math.abs(row.highDelta)));
    expect(magnitudes).toEqual([...magnitudes].sort((a,b)=>b-a));
    const gas=runSimulation({...r.inputs,source:{...r.inputs.source,category:"energy"},unit:"bcm/year"});
    expect(sensitivityAnalysis(gas,10).find(row=>row.field==="variableOpex")?.unit).toBe("USD/thousand m³");
  });
  it("does not invent change when an input starts at zero; rejects unsupported ranges",()=>{
    const r=runSimulation({...seed().inputs,discountRate:0});
    const row=sensitivityAnalysis(r,30).find(row=>row.field==="discountRate")!;
    expect(row.lowValue).toBe(0);expect(row.highValue).toBe(0);expect(row.highDelta).toBe(0);
    expect(()=>sensitivityAnalysis(r,15 as SensitivityPercent)).toThrow(/range/);
  });
  it("limits alternatives and produces replayable, versioned exported results",()=>{
    const b=base(),alts=[presetScenario(b,"optimistic",20,"opt"),presetScenario(b,"pessimistic",20,"pess")];
    const result=compareScenarios(b,alts,20),file=JSON.parse(exportComparison(result));
    expect(file.comparisonVersion).toBe(COMPARISON_VERSION);expect(file.schemaVersion).toBe(1);
    expect(compareScenarios(file.baseline,file.alternatives.map((a:{scenario:typeof b})=>a.scenario),file.sensitivityPercent)).toEqual(result);
    expect(()=>compareScenarios(b,[...alts,captureScenario("third","Third",seed()),captureScenario("fourth","Fourth",seed())],20)).toThrow(/three alternatives/);
  });
});
