# Roadmap

The roadmap is proposed and may be revised as requirements and data interoperability become clearer. Each phase should have a reviewable PR, automated checks and documentation.

| Phase | Scope | Exit criteria |
| --- | --- | --- |
| 01 | Foundation and design system | Responsive shell, accessible controls, map preview, tests, CI, documentation |
| 02 | 3D Earth engine | Real 3D globe, camera and geographic picking |
| 03 | Geospatial infrastructure | Typed geographic layers, validated geometry and data contracts |
| 04 | Country intelligence | Sourced country indicators with provenance |
| 05 | Energy networks | Verified energy assets, status and source attribution |
| 06 | Transportation | Sourced rail and port networks, marine references |
| 07 | Corridor builder | Editable hypothetical geographic connections and validation |
| 08 | Simulation engine | Versioned models, units, reproducible execution |
| 09 | Scenario comparison | Baseline and sensitivity analyses |
| 10 | Temporal intelligence | Historical and hypothetical temporal layers |
| 11 | Network analytics | Graph algorithms, bottlenecks and connectivity |
| 12 | Persistence and backend | Spatial storage, APIs, saved scenarios and ingestion |
| 13 | Performance and reliability | Profiling, workers, regression budgets, recovery |
| 14 | Production readiness | Security review, accessibility audit, deployment |
| 15 | Documentation and release | Flagship demo, architecture and release checklist |

No planned milestone is a claim of current functionality. Phase 1 validates the product direction; Phase 2 introduces a real interactive 3D sphere, local cartography and resilient Canvas fallback; Phase 3 establishes the validated asset catalog, local import, filtering and shared renderer contract. Phase 4 adds a sourced nine-country snapshot, same-year comparisons and thematic indicator overlays. Historical time series and global coverage are future expansions. Measured terrain and verified infrastructure remain future work.

Phase 5 introduces seven source-documented energy features, schematic geography and dated engineering/economic metadata. Broader coverage, surveyed data, actual flows and graph analytics remain future work.

Phase 6 introduces seven source-documented transportation features, including a project reported under construction, independent mode/lifecycle filters and a common schematic renderer. Phase 7 will focus on editable, validated hypothetical corridors.

Phase 7 adds session-scoped hypothetical corridors, direct cross-renderer waypoint picking, explicit draft/save semantics and optional typed capacity/utilization assumptions. Phase 8 will focus on versioned reproducible simulation.

Phase 8 adds deterministic, versioned single-corridor operating cash-flow calculations, explicit compatible units and inputs, last-run isolation, cumulative cash-flow visualization and JSON export. Phase 9 will focus on baseline/scenario comparison and sensitivity analysis.

Phase 9 adds session-scoped baseline capture, three alternative scenarios with compatible basis, deterministic presets, one-at-a-time sensitivity and versioned comparison exports. Phase 10 will focus on temporal intelligence.

Phase 10 adds annual dated-observation filtering, frozen snapshot versus explicit hypothetical timelines, bounded lifecycle schedules and optional playback across both renderers. Phase 11 will focus on graph connectivity and network analytics.

Phase 11 adds exact-vertex weighted multigraph analysis, connected components, degree, bridge/cycle counts, Dijkstra paths and hypothetical connectivity experiments, synchronized with filters and both renderers. Phase 12 will focus on persistence and backend infrastructure.

Phase 12 implements optional local SQLite persistence, a versioned workspace contract, typed CRUD API, scoped anonymous records and optimistic revisions. PostgreSQL/PostGIS and production authentication remain future enhancements. Phase 13 will focus on performance and reliability.

Phase 13 introduces adaptive worker analysis, bounded vertex table rendering, renderer and storage recovery, reproducible CPU benchmarks and enforced initial bundle budget. Phase 14 will focus on production readiness.

Phase 14 establishes explicit public demo/local storage modes, enforced policy and request controls, readiness/liveness, operations documentation and dependency advisory gate. Public authenticated persistence remains out of scope. Phase 15 will focus on the flagship demo, documentation and release.

Phase 15 completes the planned v1.0 scope with a guided synthetic workspace, production screenshots, a technical case study, reproducible demo metrics, documentation navigation, and a manually gated release workflow. Source readiness and public release publication are separate milestones.

## Beyond v1.0

Potential follow-ups (not committed scope): authenticated multi-user persistence; expanded source coverage and reproducible ingestion; richer uncertainty analysis; spatial search with PostGIS; hosted demonstration and operational telemetry.
