import {describe,expect,it} from "vitest";
import {MODEL_VERSION,defaultDraft,exampleSource,parseSimulationDraft,runSimulation,exportSimulation,snapshotMatches,sourceFromCorridor,type SimulationInput} from "../src/domain/simulation";
import type { Corridor } from "../src/domain/corridors";

const input=()=>parseSimulationDraft(defaultDraft,exampleSource,"Mt/year");
describe("versioned economic simulation",()=>{
  it("computes annual throughput, capital, revenue and costs in USD million",()=>{
    const r=runSimulation(input());
    expect(r.modelVersion).toBe(MODEL_VERSION);
    expect(r.currency).toBe("USD million");
    expect(r.billingUnit).toBe("tonne");
    expect(r.annualThroughput).toBe(8);
    expect(r.unusedCapacity).toBe(2);
    expect(r.initialCapex).toBe(2000);
    expect(r.annualRevenue).toBe(320);
    expect(r.annualVariableOpex).toBe(96);
    expect(r.annualOperatingCost).toBe(121);
    expect(r.annualOperatingCashFlow).toBe(199);
    expect(r.cashFlows).toHaveLength(21);
    expect(r.cashFlows[0]).toEqual({year:0,netCashFlow:-2000,discountedCashFlow:-2000,cumulativeCashFlow:-2000});
    expect(r.cashFlows.at(-1)?.cumulativeCashFlow).toBe(1980);
  });
  it("discounts end-of-year cash flows and reports simple payback separately",()=>{
    const r=runSimulation(input());
    expect(r.netPresentValue).toBeCloseTo(-2000+199*(1-1.08**-20)/.08,8);
    expect(r.undiscountedPaybackYears).toBeCloseTo(2000/199,8);
    expect(r.cashFlows[1].discountedCashFlow).toBeCloseTo(199/1.08,8);
  });
  it("supports zero discount without division by zero",()=>{
    const r=runSimulation({...input(),discountRate:0});
    expect(r.netPresentValue).toBe(r.cashFlows.at(-1)?.cumulativeCashFlow);
  });
  it("does not convert gas volume to mass or infer commodity value",()=>{
    const r=runSimulation({...input(),source:{...exampleSource,category:"energy"},unit:"bcm/year",serviceFee:5,variableOpex:2});
    expect(r.billingUnit).toBe("thousand m³");expect(r.annualThroughput).toBe(8);expect(r.annualRevenue).toBe(40);expect(r.annualVariableOpex).toBe(16);
    expect(()=>runSimulation({...input(),unit:"bcm/year"})).toThrow(/mass capacity/);
  });
  it("handles zero utilization and negative operating cash flow without fictitious payback",()=>{
    const r=runSimulation({...input(),utilization:0});
    expect(r.annualRevenue).toBe(0);expect(r.annualVariableOpex).toBe(0);expect(r.annualOperatingCashFlow).toBe(-25);expect(r.undiscountedPaybackYears).toBeNull();
    expect(runSimulation({...input(),serviceFee:12}).undiscountedPaybackYears).toBeNull();
  });
  it("reports payback only within horizon, including exact boundary and no upfront cost",()=>{
    expect(runSimulation({...input(),horizonYears:5}).undiscountedPaybackYears).toBeNull();
    expect(runSimulation({...input(),capexPerKm:1,annualFixedOpex:0,serviceFee:25,variableOpex:0,horizonYears:5}).undiscountedPaybackYears).toBe(5);
    expect(runSimulation({...input(),capexPerKm:0}).undiscountedPaybackYears).toBe(0);
  });
  it("detaches normalized inputs and replays JSON deterministically",()=>{
    const raw=input(),r=runSimulation(raw);
    raw.source.name="Changed";raw.capacity=100;
    expect(r.inputs.source.name).toBe(exampleSource.name);expect(r.inputs.capacity).toBe(10);
    const data=JSON.parse(exportSimulation(r));
    expect(data.schemaVersion).toBe(1);expect(data.modelVersion).toBe(MODEL_VERSION);
    expect(runSimulation(data.inputs)).toEqual(r);
    expect(snapshotMatches(r,input())).toBe(true);expect(snapshotMatches(r,{...input(),discountRate:9})).toBe(false);
  });
  it("derives length from saved waypoints without mutating the corridor or adopting sourced capacity",()=>{
    const c:Corridor={id:"scenario-corridor-1",name:"Test",category:"rail",waypoints:[[179,0],[-179,0]],assumptions:{capacity:4,unit:"Mt/year",utilization:50},notes:""};
    const source=sourceFromCorridor(c);
    expect(source.kind).toBe("corridor");expect(source.lengthKm).toBeCloseTo(222.39,2);
    const r=runSimulation(parseSimulationDraft({...defaultDraft,capacity:"5"},source,"Mt/year"));
    expect(r.inputs.capacity).toBe(5);expect(c.assumptions?.capacity).toBe(4);
  });
  it.each([["capacity",-1],["capacity",Infinity],["utilization",101],["serviceFee",NaN],["serviceFee",100001],["annualFixedOpex",-1],["capexPerKm",-1],["discountRate",-1],["discountRate",101],["horizonYears",0],["horizonYears",41],["horizonYears",1.2]] as [keyof SimulationInput,number][])("rejects invalid %s = %s",(key,value)=>{
    expect(()=>runSimulation({...input(),[key]:value})).toThrow();
  });
  it("rejects blank, hexadecimal, invalid source and unbounded length",()=>{
    expect(()=>parseSimulationDraft({...defaultDraft,capacity:""},exampleSource,"Mt/year")).toThrow(/Capacity/);
    expect(()=>parseSimulationDraft({...defaultDraft,capacity:"0x10"},exampleSource,"Mt/year")).toThrow();
    expect(()=>runSimulation({...input(),source:{...exampleSource,lengthKm:Infinity}})).toThrow();
    expect(()=>runSimulation({...input(),source:{...exampleSource,name:""}})).toThrow();
  });
  it("produces finite bounded outputs at maximum input values",()=>{
    const r=runSimulation({...input(),source:{...exampleSource,lengthKm:650000},capacity:1000,utilization:100,capexPerKm:1000,annualFixedOpex:100000,serviceFee:100000,variableOpex:100000,discountRate:100,horizonYears:40});
    expect(r.cashFlows).toHaveLength(41);
    expect(r.cashFlows.every(row=>Object.values(row).every(Number.isFinite))).toBe(true);
    expect(Number.isFinite(r.netPresentValue)).toBe(true);
  });
});
