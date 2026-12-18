# ADR 0009 — Versioned single-corridor economic simulation

**Status:** Accepted for Phase 8

## Context

Hypothetical geometry and optional throughput assumptions are now available. A useful economic model requires explicit units, reproducibility and a distinction between user assumptions, documented infrastructure observations, and computed results.

## Decision

Introduce a pure, bounded, deterministic single-corridor cash-flow engine with an explicit model version. Use USD million internally; mass and gas volumes retain their distinct billing units and are never converted to one another. The model snapshots source identity and length, assumed capacity, utilization, fees, operating/capital costs, discount rate and horizon. It evaluates year-zero capital and constant annual operating cash flows. The form draft and last result remain separate until the user runs the model. Changes or deletion of the current source mark older results stale. Export a versioned JSON record for replay with the same model function.

Use standard browser/React APIs and an inline SVG chart backed by the same result table; avoid adding a chart dependency for a small bounded series.

## Consequences

The calculation is inspectable and unit-testable. User-authored geometry supplies length but never validates actual route feasibility or capacity. Costs are assumptions rather than estimated market prices. Model snapshots are reproducible but not permanently stored. No cross-corridor aggregation, demand model, financial advice or macroeconomic forecast is implied. Comparison and sensitivity remain Phase 9 work.

## Alternatives

Running every keystroke would allow invalid drafts to replace valid results. Using sourced capacity as a default would imply real infrastructure forecasts. A multi-currency, multimodal discounted model would introduce dependencies and assumptions not established by the current dataset. These alternatives were rejected in favor of a small explicit versioned model.
