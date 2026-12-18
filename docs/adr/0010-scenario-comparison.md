# ADR 0010 — Detached scenario snapshots and bounded local sensitivity

**Status:** Accepted for Phase 9.

## Context

A deterministic economic simulation exists, but evaluation of multiple hypothetical runs requires reproducible inputs and comparable units, length and time horizon. Draft edits, deleted corridors, and reruns must not silently change previously captured comparisons.

## Decision

Capture a validated completed run in a detached named snapshot, recomputing outputs from canonical inputs using the existing engine version. The comparison supports one baseline and three alternatives, and enforces compatible source identity/category/length, capacity unit and operating horizon. Discount rates may vary, and a notice makes this difference explicit. Replace baseline explicitly clears alternatives. All state is session-only.

Model presets use visible, bounded relative assumption changes; they carry no probabilities. Sensitivity evaluates each baseline assumption separately at lower and higher relative bounds; rank cases by largest absolute NPV delta. Keep actual clipped bounds and result values. Export a versioned comparison JSON containing input/output snapshots and sensitivity results for replay.

Reuse inline SVG, responsive HTML and accessible tables rather than adding a chart package.

## Consequences

Results are deterministic and inspectable, independent of mutable form or corridor data. The common basis deliberately prevents nominally similar but unit/horizon-incompatible comparisons; cross-corridor normalization remains future work. No global uncertainty, economic forecast, probabilistic analysis, or persistent scenario management is claimed. Replacing a baseline discards its alternatives explicitly.

## Alternatives

Automatic comparison of all drafts, cross-unit aggregation and stochastic sensitivity were rejected because the input dataset does not establish conversion factors, probabilities or inter-variable correlations. A pure bounded relative perturbation is easier to explain, test and replay.
