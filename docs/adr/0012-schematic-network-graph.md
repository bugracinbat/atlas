# ADR 0012 — Derive a schematic graph from visible assets

- Status: accepted
- Context: ATLAS stores authored schematic geometry with separate evidence, temporal and layer filters; it does not hold actual routable network data.

## Decision

Derive an undirected multigraph from exact consecutive LineString vertices after existing visibility filters. Separate scopes and evidence choices; default to hypothetical transport. Preserve parallel segment identity and provenance. Use pure components, low-link bridge counting, degree and weighted path algorithms. Permit only hypothetical omissions in a detached graph with identical baseline node population. Draw an independent non-pickable cyan overlay from the actual selected path segments on both map engines.

## Consequences

Graph computations are reproducible and isolated from model, map picking and source status. Shared coordinates are hypothetical topological assumptions, not verified connectivity or navigation. No snapping, inferred intersections, direction, capacity aggregation, commodity compatibility, actual bottleneck rankings or forecast. Source geometry stays visible during omission. The graph remains session-derived, not persisted. A future backend can provide explicit topology and directed edge contracts independently.
