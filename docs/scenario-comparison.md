# Scenario comparison · Phase 9

Compare the consequences of explicit hypothetical economic assumptions, using the existing `atlas-economics/1.0.0` model. This is local, deterministic arithmetic and is **not** a probabilistic forecast, investment recommendation or infrastructure appraisal.

## Workflow

1. The workspace initially loads a labeled illustrative example baseline and two bundled 20% variants. Run your own simulation above the comparison panel if desired.
2. Select **Replace baseline & clear alternatives** to capture the last completed run and discard prior alternatives. This is an explicit session-only action. Changes to draft input do not affect previously completed captures.
3. Edit assumptions in Economic simulation and select **Run simulation**. In Scenario comparison, provide an optional unique name and select **Capture alternative**. If omitted, a session identifier supplies a name. A baseline and at most three alternatives can be compared. Remove an alternative with its labeled remove button.
4. Alternatively choose a range (±5/10/20/30/50%) and add an **Optimistic** or **Pessimistic** preset derived from the current baseline. The range controls new presets and current sensitivity analysis, not previously captured results.
5. Inspect overlaid cumulative cash flows and the metrics/assumptions table. On mobile, the table scrolls horizontally. Differences in NPV, initial capital cost and annual operating cash flow are shown as signed absolute differences from baseline. An explicit notice appears if discount rates differ.
6. Inspect one-at-a-time NPV sensitivity with the actual low/high assumption values and an expandable numerical table. Download all results with **Export comparison JSON**.

The example baseline is independent of the editable economic form; capturing uses the completed last run, even if current form values are invalid or stale. Captures retain model inputs after corridor geometry or name changes, after deletion, or after rerunning with new inputs. Refresh discards the comparison.

## Compatibility and replay

A baseline and alternatives must have the same economic model version, source kind/ID/category and exact spherical length, capacity unit and operating horizon. This avoids silently comparing different volume units or cumulative flows across different time spans. Source names may change, and same-length geometry changes produce identical length-based arithmetic. Discount rates may vary and their effect is explicitly included in NPV differences. Cost values are constant USD million on the same basis as Phase 8.

Comparison snapshot records are constructed via `captureScenario`, which revalidates canonical inputs and recomputes outputs with the model rather than trusting potentially stale result properties. IDs and case-insensitive names must be unique; max name length is 60 plain-text characters. All computations are independent of current corridor state. No browser storage, remote request, random number or date is required.

`atlas-comparison/1.0.0` exports a local JSON record containing schemaVersion 1, economic model version, baseline, alternatives and signed metric deltas, selected relative sensitivity range, actual varied input values, low/high NPV and NPV deltas. Replay with `compareScenarios(file.baseline, file.alternatives.map(item => item.scenario), file.sensitivityPercent)` in the same version. No JSON import or server persistence exists.

## Presets

For a chosen relative change p (e.g. 20% = 0.20):

| Parameter | Optimistic | Pessimistic |
| --- | --- | --- |
| Utilization | baseline × (1 + p) | baseline × (1 − p) |
| Service fee | baseline × (1 + p) | baseline × (1 − p) |
| Capital cost per km | baseline × (1 − p) | baseline × (1 + p) |
| Fixed annual operating cost | baseline × (1 − p) | baseline × (1 + p) |
| Variable cost | baseline × (1 − p) | baseline × (1 + p) |
| Capacity, discount rate, horizon, length | unchanged | unchanged |

Inputs are clamped to the original engine limits (e.g. utilization cannot exceed 100%). The metrics table shows actual inputs; preset names describe the requested range rather than a realized percentage for every parameter. These labels describe hypothetical changes in operating assumptions; they are not predictions or probability intervals.

## Sensitivity analysis

One-at-a-time analysis perturbs each of seven variables independently: annual capacity, utilization, capital cost per km, fixed annual operating cost, service fee, variable operating cost and discount rate. For a baseline input x, evaluate the model at max(0, x × (1 − p)) and min(engine limit, x × (1 + p)), preserving all other baseline inputs. Percentage values use relative changes, not percentage-point shifts. A zero input stays zero. A bounded row is explicitly labeled, and actual low/high values are shown.

Return low/high NPV and signed delta versus baseline NPV. Rows are ranked by the maximum absolute NPV change among their two evaluations. The chart centers on zero and encodes lower and higher input bounds separately, with numeric values. It is not a derivative, global sensitivity, uncertain probability distribution, Monte Carlo model or forecast. No correlations or simultaneous perturbations are implied by the sensitivity rows.

## Reproducible fixture

Using the model's fictional 1,000 km railway example at 10 Mt/year, 80% utilization, $40/tonne fee, $2M/km capex, $25M/year fixed cost, $12/tonne variable cost, 8% discount and 20 years:

- Base NPV is approximately −$46.19M.
- Optimistic 20% changes utilization to 96%, fee to $48/tonne, capex to $1.6M/km, fixed cost to $20M/year, and variable cost to $9.6/tonne.
- Pessimistic 20% changes utilization to 64%, fee to $32/tonne, capex to $2.4M/km, fixed cost to $30M/year, and variable cost to $14.4/tonne.
- Fee-only sensitivity at ±20% evaluates $32 and $48/tonne, leaving other assumptions unchanged.

Tests compare exact calculated values to the unchanged model and check replay equality, unique identities, compatibility, bounds, zero inputs, snapshot detachment and missing payback. Browser tests cover last-run capture, replacing the baseline, max scenarios, duplicates, changing the sensitivity range, JSON output and handling different horizons and discount rates. Both desktop and mobile use the same domain logic. Accessibility scans and table/chart labels help support non-visual inspection.

All Phase 8 economic limitations remain: constant pricing/volume, no actual feasibility study, taxation, financing, construction timeline, inflation, residual value, or macroeconomic effects. Phase 10 will introduce temporal intelligence separately.
