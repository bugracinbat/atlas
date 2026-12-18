# ADR 0006 — Separate documented energy facts from schematic geometry

- Status: Accepted
- Date: 2026-12-17

## Context

ATLAS previously displayed only reference points, hypothetical routes and unverified imports. Public reporting establishes that energy corridors exist or have been proposed, but it does not validate a hand-drawn map geometry, current flow or current operational condition. Energy capacity is also heterogeneous across commodities, units and definitions.

## Decision

Introduce a curated evidence class and optional energy metadata, distinct from imported assertions. Record commodity, broad direction, status observation date, retrieval date and separately sourced capacity value, unit, basis and publication date. Render the same region-level schematic in Canvas and WebGL with distinct documented operating and planned styling. Keep generic status plus independent energy commodity/lifecycle filters. Prevent the local parser from creating curated status or metadata, and avoid calculated distances or exact-looking coordinates for schematic records.

## Consequences

The product can explore documented pipeline and export-region data offline with transparent evidence limits. It cannot claim current operational availability, detailed infrastructure geometry, project commissioning, flow capacity aggregation or physical network connectivity. Future ingestion providers must preserve source attribution and review dates; graph modeling requires explicit topology rather than assuming nearby schematic coordinates are connected.
