# Architecture

## Goals
ATLAS separates an interactive geographic workspace from domain modeling, scenario evaluation and (eventually) server-side spatial storage. A reviewer should be able to inspect model assumptions without understanding rendering implementation.

## Module boundaries

| Module | Responsibility | Dependencies |
| --- | --- | --- |
| `src/domain/demo.ts` | Validated, deterministic fictional flagship snapshot | Existing domain validators |
| `src/components/flagship-demo.tsx` | Explicit load confirmation and guided navigation | React, workspace |
| `app/` | Server-rendered application entry point and metadata | Next.js |
| `src/components/atlas-workspace.tsx` | Accessible interactive orchestration | React, domain, UI, map |
| `src/components/ui.tsx` | Reusable section heading, status badge, labeled toggle/range/icon button | React |
| `src/components/globe-viewport.tsx` | React lifecycle bridge for lazy-loaded WebGL renderer | Three.js engine |
| `src/geospatial/` | Globe engine, texture creation, sphere and camera math | Three.js, D3, TopoJSON |
| `src/components/map-preview.tsx` | Draw projected geography and reference links, pointer selection | Canvas, d3-geo, topojson-client |
| `src/domain/assets.ts` | Typed catalog, bounded GeoJSON decoder, filtering, evidence labels, spherical lengths | D3 geographic math |
| `src/components/asset-catalog.tsx` | Local import, catalog and feature inspector | React, domain |
| `src/domain/countries.ts` | Dated WDI provider, indicator values, bins and comparison | No framework |
| `src/geospatial/countries.ts` | Numeric country IDs, centroids and spherical containment | D3, TopoJSON |
| `src/components/country-intelligence.tsx` | Country chooser, profiles, map indicator and comparison | React, domain |
| `src/domain/workspace.ts` | Versioned canonical saved snapshot, settings and analysis inputs | Pure domain |
| `src/server/workspace-repository.ts` | Repository interface, SQLite migration and transactional CRUD | Node SQLite |
| `src/server/workspace-http.ts` | HTTP validation, session isolation, response contract | Repository |
| `src/components/workspace-library.tsx` | Explicit workspace save, load, revision and deletion controls | React, API |
| `src/domain/network.ts` | Exact vertex multigraph, connectivity, degree, bridges, weighted paths and hypothetical omission | Asset domain |
| `src/components/network-analytics.tsx` | Graph metrics, path controls and reversible experiment | React, domain |
| `src/domain/temporal.ts` | Pure annual evidence eligibility, validated scenario milestones and stage metadata | Domain asset types |
| `src/components/temporal-explorer.tsx` | Accessible timeline, playback, records and local schedule editor | React, domain |
| `src/domain/comparison.ts` | Detached snapshots, compatibility, pure presets, sensitivity, comparison export | Simulation domain |
| `src/components/scenario-comparison.tsx` | Baseline/alternative capture, comparative charts and tables | React, domain |
| `src/domain/simulation.ts` | Pure versioned economic engine, explicit units, canonical input and export | Domain types |
| `src/components/simulation-workbench.tsx` | Draft/run boundary, metrics, chart and download | React, domain |
| `src/domain/corridors.ts` | Typed draft validation, assumptions, preview and asset adapters | Domain types |
| `src/components/corridor-builder.tsx` | Session corridor authoring, explicit controls | React, domain |
| `src/domain/transport.ts` | Curated transport evidence, lifecycle, capacity and pure visibility predicate | Domain types |
| `src/components/transport-network.tsx` | Transport mode and lifecycle filters and source inspector | React, domain |
| `src/domain/energy.ts` | Curated dated energy data, capacity contracts and filters | Domain types |
| `src/components/energy-network.tsx` | Energy filtering, map integration and source inspector | React, domain |
| `src/domain/scenario.ts` | Reference data, types, search and pure throughput evaluation | No framework |
| `src/styles/tokens.css` | Semantic color and sizing values | CSS |

```mermaid
sequenceDiagram
  actor User
  participant UI as Workspace
  participant Map as Canvas renderer
  participant Domain as Scenario domain
  User->>UI: Toggle layer / change view
  UI->>Map: Updated render props
  Map-->>UI: Hub selection
  User->>UI: Edit capacity and utilization
  UI-->>User: Inputs pending
  User->>UI: Update model preview
  UI->>Domain: calculateThroughput(applied input)
  Domain-->>UI: Annual throughput
  UI-->>User: Capacity, throughput, unused capacity
```

## Rendering and state
The default map is a client-only real WebGL sphere with local 1:50m cartographic textures and 3D curved route overlays. The regional view and WebGL fallback use the original Canvas 2D renderer with generalized geography. WebGL draws on demand for control changes, property updates, resize and bounded focus animation. Pixel ratio is capped at 1.5 for WebGL and 2 for Canvas 2D. The sphere is not measured terrain or satellite imagery. Geographic points use longitude/latitude in decimal degrees. Layer settings, status filter, selected asset, projection, zoom, imported dataset, input and applied model values are local state. The workspace derives a shared visible asset array consumed by both renderers. The WebGL engine diffs by immutable asset identity to reuse unchanged GPU objects and disposes removed line geometries; Canvas draws from the same feature list. The asset parser validates the entire collection before state replacement. No persistence, network requests or background simulation service is required.

The canvas has an accessible description; the same reference hubs are available in the DOM search results, and hub selection is not pointer-only. The viewport is a responsive grid with stacked panels on narrow screens. Focus states, accessible switch names, explicit range labels and reduced-motion preferences are implemented.

## Proposed evolution
Phase 2 selected Three.js with a custom sphere behind a renderer boundary (ADR 0003). Real camera controls and picking are implemented; terrain and provider-backed imagery remain optional future additions. A later phase should introduce verified datasets with version, license, observation date and asset status. Domain modeling should remain independent of rendering and transport. A PostGIS API and background processing may be introduced once dataset size and persistence requirements justify their complexity.

Target execution flow (not implemented):
1. Validate and normalize source data.
2. Persist spatial features and provenance.
3. Query visible geographic bounds.
4. Build a typed scenario graph from infrastructure assets and user assumptions.
5. Execute versioned deterministic models.
6. Return results alongside assumptions, limits, and uncertainty.

Avoid coupling a calculation to a particular UI selection, importing server-only data into client components, or using AI-generated numbers as source data.

## Limitations
The current catalog has no authoritative asset status, route feasibility, snapping, drag-to-pan in the 2D map, surveyed lengths, costs, uncertainty estimates, or real-time feed. Spherical length is computed from supplied vertices, not a navigational route. The year slider is a label only. It is intentionally honest and extensible rather than prematurely complex.

## Country intelligence
The dated WDI provider remains independent of draft/applied scenario state. Both renderers share country mode, selection ID and map indicator, with geometry picking from the same 1:110m country topology. WebGL converts a raycast hit back to longitude/latitude; Canvas inverts its projection. A third texture is updated only when the country/indicator changes and disposed on unmount. Explicit missing data cannot become zero. See [ADR 0005](docs/adr/0005-country-snapshot.md).

## Energy network
Curated energy records share the asset contract but add provenance-bound capacity and lifecycle fields; imported features never receive those fields. The workspace intersects energy-only filters with map layer/status filters and feeds the same immutable visible list to both renderers. Shared style keys keep documented planned/operational distinct. Energy facts are not connected to scenario calculations. See [ADR 0006](docs/adr/0006-energy-evidence.md).

Transportation evidence uses the same asset contract and shared renderer styles, with an independent overlay and transport-only filters. Source capacity and lifecycle never feed the scenario engine. See [ADR 0007](docs/adr/0007-transport-evidence.md).

## Hypothetical corridor authoring

The workspace owns separate draft and committed records. Both renderers return geographic positions in explicit picking mode. Temporary preview assets are appended to the shared renderer list, but excluded from the catalog and asset picking. Validated saved records become hypothetical assets with session-only provenance. See [ADR 0008](docs/adr/0008-corridor-authoring.md).

## Economic simulation

The workbench derives a source snapshot from a saved hypothetical corridor or the illustrative example. A validated draft is passed to the pure versioned engine; changing inputs does not mutate its last result. The exported JSON includes canonical input, currency, model version and complete annual cash flows. The existing throughput preview and scenario year remain separate. See [ADR 0009](docs/adr/0009-versioned-simulation.md).

## Scenario comparison

The simulation workbench passes its last completed result and stale flag to a separate comparison component. Capture recomputes canonical detached snapshots, and pure comparisons enforce model/source/unit/horizon compatibility. One-at-a-time sensitivity varies only one validated baseline field per evaluation; the versioned export preserves actual inputs and outputs. See [ADR 0010](docs/adr/0010-scenario-comparison.md).

## Temporal intelligence

The workspace owns mode, selected year and local schedules. The pure domain composes temporal eligibility before the existing category, evidence and network-specific filters; both renderers receive the same list. Draft features remain independently visible. The timeline renders dated observations and explicitly hypothetical stages without changing asset provenance. Source records, country indicators, financial models and geographic boundaries are not time series. See [ADR 0011](docs/adr/0011-temporal-evidence.md).

## Network analytics

A pure graph is derived from the committed visible line assets after temporal and existing layer filters. The workspace owns scope, evidence, endpoints, omission and overlay preference. Small graph analysis is memoized and larger requests use a cancellable module worker with the same pure contract; hypothetical omission uses a detached adjacency while retaining baseline vertices. Both renderers consume a separate list of exact traversed segments, excluded from picking and asset counts. See [ADR 0012](docs/adr/0012-schematic-network-graph.md).

## Persistence

Phase 12 adds optional local Node-runtime route handlers and a durable SQLite repository. Committed inputs are canonicalized at save and restore; ephemeral state and derived output are not stored. Browser-session ownership and revision checks isolate records and reject stale mutations. No database is opened unless ATLAS_DB_PATH is set. See [ADR 0013](docs/adr/0013-local-workspace-persistence.md).

## Performance and reliability

Phase 13 isolates larger graph computation from the interaction thread and does not expose stale results while requests are pending. The renderer is draw-on-demand with geometry reuse, coalesced Canvas drawing and failure isolation. Workspace writes use a timeout and explicit recovery, not retries. CPU benchmarks and the initial JS budget are documented in [performance methodology](docs/performance.md) and [ADR 0014](docs/adr/0014-adaptive-analysis.md).

## Deployment and security boundary

Phase 14 separates public in-memory demo from local-only SQLite persistence. Runtime configuration forbids public database access, local browser requests require loopback host and port, and bounded abuse controls precede parsing or writes. Liveness is independent of data readiness; redacted logs correlate operation outcomes. See [deployment](docs/deployment.md) and [ADR 0015](docs/adr/0015-deployment-boundaries.md).

## v1.0 demonstration boundary

The flagship fixture enters through the same validated snapshot restoration boundary as a saved workspace, without writing to persistence. Loading it detaches the active saved revision; the user must explicitly save a new workspace. The fixture is synthetic, and no future-year selection changes observed source facts. See [guided demo](docs/flagship-demo.md).
