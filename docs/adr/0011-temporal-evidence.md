# ADR 0011 — Separate dated evidence from hypothetical time

- Status: accepted
- Context: Phase 10 introduces a map timeline, but the existing catalog holds sparse dated source observations and hypothetical geometries, not historical state series.

## Decision

Use a pure temporal eligibility function with three explicit modes. The annual ledger maps curated IDs to existing dated observations; it accepts neither import dates nor arbitrary status text. Keep source status immutable and show frozen documented observations in future mode. Model fictional milestones as a separate validated schedule keyed to built-in or locally saved hypothetical assets. Compose eligibility before existing map filters; continue feeding the same asset list to both renderers. Keep drafts separate and retain the full catalog for inspection.

## Consequences

A user can inspect evidence available through a year, compare it with an explicit hypothetical future and play the timeline. A project never becomes a documented operating connection by moving the slider. The tradeoff is sparse historical coverage and no historical capacity, country boundaries, closure events or reconstruction. Schedules disappear on refresh; a later persistence phase can introduce a versioned storage schema. The economic model remains unaffected.
