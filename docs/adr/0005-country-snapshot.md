# ADR 0005 — Separate observed country indicators from hypothetical scenarios

- Status: Accepted
- Date: 2026-12-17

## Context

Country comparisons require reliable identifiers, consistent units and explicit observation years. The existing simulator uses hypothetical scenario inputs and a freely adjustable year; coupling those inputs to published metrics would imply unsupported forecasts.

## Decision

Use a dated, bundled World Bank WDI regional snapshot behind a small data-provider contract. Join on Natural Earth numeric IDs rather than display names. Render a shared thematic palette with explicit missing-data semantics; distinguish country and infrastructure picking modes. Profile metrics and comparison calculations are pure functions; map rendering consumes the same palette and shape identifiers. Keep the scenario year entirely independent.

## Consequences

The initial snapshot works offline, needs no keys, and is reproducible. Only nine profiles have indicator data; other numeric country geometries can be selected but display no data. Published GDP is rounded at the source; derived GDP per capita is approximate. Data will age until manually refreshed. Future live or historical providers must maintain source, units, per-observation year, missingness and compatibility checks. Generalized geographic borders are not authoritative.
