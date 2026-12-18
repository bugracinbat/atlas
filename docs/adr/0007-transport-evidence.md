# ADR 0007 — Curated transportation evidence

**Status:** Accepted for Phase 6

## Context

Rail, ferry and regional port observations need to share asset rendering and filtering without suggesting that simplified geometry is a navigable network or that a published capacity is actual freight.

## Decision

Add an optional transport-specific, source-dated facts contract to the shared asset type. Curated features are immutable in the shipped snapshot. Retain the common evidence styling; a reported project (including construction) uses the documented-project style rather than the hypothetical or operating style. Use a separate, initially disabled transport overlay and mode/lifecycle filters. Continue applying shared category and evidence filters. Reuse common source inspection UI styling, but keep energy and transport facts as distinct contracts.

Do not infer schedules, freight flow, surveyed geographic alignment, berth locations or network connectivity. Do not allow untrusted GeoJSON properties to populate curated facts. Neither source data nor the scenario year changes illustrative model inputs.

## Consequences

The shared renderer and selection behavior remain unchanged; evidence semantics are testable pure domain logic, and datasets can evolve independently. Curated transport needs no new dependency or runtime network access. Two transport visibility conditions (overlay and category) are intentional and the inspector reports hidden selections. Actual network graph construction, transport-cost models and time-dependent availability remain future work.

## Alternatives

Turning on all curated links by default would clutter the initial map. A unified energy/transport capacity field would erase incompatible measurement meanings. Routing directly over schematic geometry would misrepresent evidence quality. Each was rejected.
