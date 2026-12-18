# Economic simulation · Phase 8

ATLAS provides a local, deterministic single-corridor operating cash-flow model. It is an educational arithmetic scenario, **not** a cost estimate, market-data feed, investment recommendation, infrastructure feasibility study, traffic forecast or economy-wide impact model.

## Run a scenario

1. Open **Economic simulation** beneath the hypothetical corridor editor.
2. Choose the illustrative 1,000 km example or a saved hypothetical corridor. A saved corridor supplies its schematic spherical waypoint length. Saved capacity and utilization are copied if present; otherwise the corresponding inputs are blank. All cost defaults are fictional. Select or reload a source to copy again.
3. Edit the explicit assumptions, including capacity units, service fee, costs, horizon and discount rate. Gas-volume billing is per thousand cubic metres, not per tonne. Changing capacity units clears capacity, service fee and variable cost so that a mass quantity cannot silently become a volume quantity.
4. Select **Run simulation**. Edits or a deleted source do not mutate a previous result; the stale-result indicator makes this visible. A deleted source cannot be used for another run. A geometry edit changes the length used for the next run.
5. Inspect the derived metrics, cumulative cash-flow chart and expandable annual table. **Export run JSON** downloads the last completed run, including canonical input snapshot, unit definitions, model version, annual results and schema version. It is not a saved workspace; no upload/import feature is implemented.

The initial results are calculated from the fictional example. The existing illustrative throughput slider and scenario-year label are independent from this workbench. No source-documented capacity enters the model implicitly.

## Input contract

| Input | Unit | Bounds / meaning |
| --- | --- | --- |
| Source length | km | 0–650,000; schematic distance or explicit example length |
| Annual capacity | Mt/year or bcm/year | 0–1,000 |
| Utilization | percent | 0–100 |
| Capital cost per km | USD million/km | 0–1,000 |
| Fixed operating cost | USD million/year | 0–100,000 |
| Service fee | USD/tonne or USD/thousand m³ | 0–100,000 |
| Variable operating cost | USD/tonne or USD/thousand m³ | 0–100,000 |
| Discount rate | percent/year | 0–100 |
| Operating horizon | years | whole number 1–40 |

All numeric inputs must be finite. Bounds are technical safety limits, not recommended values. Rail and maritime require mass capacity; energy allows either mass or gas-volume capacity. No mass-to-volume conversion is attempted. The source contract contains a source kind, ID, name, category and derived length; route geometry is not needed to reproduce the arithmetic. Currency is constant USD millions; no foreign exchange is modeled.

## Model atlas-economics/1.0.0

Let L be schematic length in kilometres; C capacity; U utilization as percentage; K capital cost per kilometre; F annual fixed operating cost; P service fee; V variable operating cost per billing unit; r discount rate expressed as a decimal; and N operating years.

- Throughput Q = C × U / 100; unused capacity = C − Q.
- Initial capital expense I = L × K (USD million).
- Annual service revenue R = Q × P (USD million/year).
- Annual variable expense = Q × V (USD million/year).
- Annual operating expense O = F + Q × V.
- Annual operating cash flow A = R − O.
- Year 0 net cash flow = −I; for years 1 through N, net cash flow = A.
- Discounted cash flow in year t = A / (1 + r)^t, with year 0 outlay unchanged.
- NPV = −I + sum of discounted annual cash flows over years 1 through N.
- Undiscounted simple payback = I / A only when A > 0 and the result lies within N; zero if I = 0 (no initial outlay). It is otherwise reported as not reached.
- Cumulative cash flow at year t = −I + t × A.

One Mt equals one million tonnes and one bcm equals one million thousand-cubic-metre billing units. Thus multiplying either annual flow magnitude (in millions of its billing unit) by USD per billing unit yields USD millions/year. A zero discount rate is supported by direct annual summation rather than a division-based annuity shortcut.

The model assumes a single upfront capital outlay, equal annual volumes and operating inputs, and year-end annual cash flows. It omits taxes, financing, inflation, working capital, construction delays, maintenance capex, residual value, externalities and route suitability. A maritime length-indexed capital assumption is merely a configurable proxy and not ship or port construction costing. Service revenue is not the value of transported goods. Positive NPV does not establish real-world attractiveness.

## Reproducible fixture

The example uses length 1,000 km; capacity 10 Mt/year; 80% utilization; capital cost $2M/km; $25M/year fixed cost; $40/tonne service fee; $12/tonne variable cost; 8% discount rate; 20 operating years.

Expected outputs: throughput 8 Mt/year, upfront capital $2,000M, annual revenue $320M, annual operating expense $121M, annual operating cash flow $199M, year-20 cumulative cash flow $1,980M, NPV approximately −$46.19M and undiscounted payback approximately 10.05 years. Values are invented for testing, not estimated from a real corridor.

## Architecture, testing and reproducibility

The pure domain functions `parseSimulationDraft`, `validateSimulationInput`, `runSimulation`, `snapshotMatches`, and `exportSimulation` are in `src/domain/simulation.ts`. The React workbench keeps form draft and last result separate. A canonical input snapshot detaches the model from mutable corridor objects. The JSON contains schemaVersion 1 and modelVersion atlas-economics/1.0.0; the same version and canonical input produce the same numerical result. No random number, current date, network call, UI state or browser storage is used by the engine.

Unit tests cover the closed-form fixture, discounting, zero and negative cash flow, unit compatibility, payback, numeric bounds, antimeridian geometry, output finiteness, snapshot isolation and JSON replay. Desktop/mobile regressions verify explicit-run semantics, validation, JSON capture, corridor sourcing, gas units and deletion. The accessible table presents the complete data behind the chart. Floating-point values retain computational precision in JSON; UI values are rounded for display.

When changing model equations, input semantics, output definitions or timing, bump the model version and add a regression fixture. Scenario comparison and sensitivity analysis are scheduled for Phase 9.

Phase 9 consumes a completed run for explicitly captured comparisons and bounded sensitivity; it does not modify the economic model version. See [scenario comparison](scenario-comparison.md).

Phase 10's timeline affects map eligibility only. Simulations and comparison results retain their explicit operating horizons and never derive inputs, calendar-year cash flows or forecasts from hypothetical lifecycle schedules.
