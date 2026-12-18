# ATLAS

**The world, interconnected.**

ATLAS is an open-development global infrastructure and economic scenario explorer. Its map-first interface is designed to help users understand geographic connections, construct transparent hypothetical infrastructure scenarios, and eventually compare their implications.

> Phase 14 — v0.14.0: deployment modes, operational readiness, browser security policy, API abuse controls and audited runtime dependencies. ATLAS is not a live infrastructure database, an economic forecast, or a routing tool.

## Workspace preview

![ATLAS desktop workspace showing saved workspaces and geospatial analysis](docs/screenshots/desktop.webp)

[View the mobile saved workspace panel](docs/screenshots/mobile.webp). Screenshots show the Phase 12 production build; Phases 13–14 retain its visual design. [Network analytics](docs/screenshots/network-analytics.webp) · [Hypothetical experiment](docs/screenshots/network-experiment.webp) · [Lifecycle ledger](docs/screenshots/temporal-records.webp).

## Explore the workspace

- Large visible network analyses run in a browser worker with stale-result cancellation, a bounded fallback and paginated vertex metrics.

- Explicitly save, load, update or delete committed workspaces using optional local SQLite storage. Configure `ATLAS_DB_PATH` to enable the backend.
- Rotate the 3D globe with mouse drag, touch or arrow keys; zoom via wheel, pinch or labeled controls. Select a hub to focus the camera.
- Switch to the 2D regional Mercator map. If WebGL is unavailable or context is lost, a 2D orthographic globe remains usable.
- Enable or disable illustrative energy, rail, maritime, hub and boundary layers.
- Search the infrastructure asset catalog, inspect reference hubs and select hypothetical or imported features.
- Import a bounded GeoJSON FeatureCollection of points and lines, inspect declared provenance and approximate surface length, and filter by layer/evidence status.
- Download the fictional example dataset from the catalog to try an import. Local imports are atomic, remain in memory until explicitly saved, and are never treated as independently verified.
- Capture comparable simulation runs, overlay cumulative cash flows, compare metrics and assumptions, and evaluate bounded one-at-a-time NPV sensitivity with versioned JSON export.
- Run a deterministic single-corridor economic model with explicit capacity, cost, fee, discount-rate and horizon assumptions, currency/volume units, cash-flow chart, annual table and downloadable versioned results.
- Create, preview, edit and delete local hypothetical corridors using geographic map picking, reference cities or manual coordinate input; add optional typed assumptions.
- Explore seven source-documented transport references with mode and lifecycle filtering, regional geometry and dated source inspection.
- Explore seven source-documented energy features, with commodity and lifecycle filters, schematic routes, dated capacity and explicit provenance.
- Explore country profiles with dated World Bank indicators across nine corridor-region countries; compare countries and visualize four thematic overlays. Switch map picking between countries and assets. Missing observations remain explicit.
- Adjust annual capacity and utilization, apply the inputs and see calculated throughput and unused capacity.
- Analyze the visible schematic graph with exact shared vertices, weighted shortest paths, component/bridge/cycle metrics and reversible hypothetical corridor omissions. Highlight traversed segments across renderers; no real routing or capacity is inferred.
- Explore dated catalog observations by year, or switch to a fictional future with explicit lifecycle milestones, manual controls and opt-in timeline playback. Author schedules for saved hypothetical corridors. The year does not change source facts, country observations or model arithmetic.
- Collapse the layer and scenario panels; use the same workflow on mobile.

Both renderers use bundled Natural Earth country data rather than a remote basemap service. The 3D globe is a shaded sphere with a generated cartographic texture, not satellite imagery or terrain elevation. Illustrative connections are hypothetical; curated energy and transportation connections represent broad documented corridors, not surveyed alignments. Imported claims are marked unverified unless explicitly hypothetical. No account, API key or paid map service is required.

## Quick start

Requirements: Node.js 24 (see `.nvmrc`), npm. Optional persistence requires native `node:sqlite` (Node 22.13+).

```sh
npm ci
npm run dev
```

Open http://localhost:3000. To enable persistent workspaces locally, run `ATLAS_DEPLOYMENT=local ATLAS_DB_PATH=.atlas/workspaces.sqlite npm run dev -- --hostname 127.0.0.1` or `docker compose up --build`. For a public demo, explicitly use `ATLAS_DEPLOYMENT=public` with no database path, or `docker compose -f compose.public.yaml up --build` behind an HTTPS reverse proxy. Public mode refuses persistence; never expose the local storage API externally. See [deployment and operations](docs/deployment.md).

```sh
npm run check                 # ESLint, TypeScript, unit tests, production build, JS budget
npm run benchmark             # Reproducible synthetic CPU benchmarks
npm run check:bundle          # Enforced gzip initial-route budget after build
npm run smoke:deployment      # Real public/local deployment mode checks
npm run audit:production      # Runtime dependency advisory gate
npx playwright install chromium
npm run test:e2e              # desktop, mobile, and baseline axe scans
```

The E2E suite starts the production server; build first. If Chromium is already installed, set `CHROMIUM_PATH` to its executable.

## Architecture at a glance

```mermaid
flowchart LR
  A[Next.js App Router] --> W[Client workspace]
  W --> U[Reusable controls and design tokens]
  W --> Q[Workspace snapshot contract]
  Q --> API[Next.js workspace API]
  API --> DB[SQLite repository]
  W --> Y[Temporal eligibility and schedules]
  Y --> M
  Y --> G[Derived graph and pure algorithms]
  G --> M
  W --> M[WebGL globe / Canvas fallback]
  W --> S[Pure scenario domain]
  W --> C[Validated asset catalog]
  W --> V[Versioned economic simulation]
  H --> V
  V --> J[Scenario comparison and sensitivity]
  W --> H[Hypothetical corridor editor]
  H --> C
  W --> T[Transportation explorer]
  T --> C
  W --> E[Energy network explorer]
  E --> C
  W --> I[Country intelligence]
  I --> P[Offline WDI snapshot]
  I --> M
  C --> M
  M --> N[Bundled Natural Earth TopoJSON]
  C --> D[Built-in reference assets / local GeoJSON]
  S --> R[Deterministic results]
```

| Concern | Current implementation |
| --- | --- |
| Application | Next.js App Router, React, TypeScript |
| Cartography | Three.js WebGL, OrbitControls, D3 geographic projections, Canvas 2D fallback, TopoJSON |
| Styling | CSS custom properties, responsive grid, Lucide icons |
| Model | Pure typed capacity and utilization calculation |
| Quality | ESLint, strict TypeScript, Vitest, Playwright, axe-core |
| CI | GitHub Actions: quality and browser jobs |

Optional local SQLite persistence and browser-session isolation are available. Account authentication, production multi-tenant storage, PostgreSQL/PostGIS, live infrastructure feeds, measured terrain and satellite imagery remain future milestones.

## Documentation

| Document | Purpose |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | Boundaries, data flow, rendering, state and evolution |
| [Design system](docs/design-system.md) | Design tokens, components, interaction and accessibility |
| [Data sources and methodology](docs/data-methodology.md) | Provenance, assumptions and limits |
| [Roadmap](docs/roadmap.md) | Phased development plan |
| [ADR 0001](docs/adr/0001-map-preview.md) | Why the foundation uses a local Canvas map |
| [Deployment and operations](docs/deployment.md) | Modes, security, probes, recovery and deployment checklist |
| [ADR 0015](docs/adr/0015-deployment-boundaries.md) | Deployment boundary and operational decisions |
| [Performance and reliability](docs/performance.md) | Worker strategy, tested recovery, benchmarks and bundle budget |
| [ADR 0014](docs/adr/0014-adaptive-analysis.md) | Adaptive analysis and renderer design decisions |
| [Workspace persistence](docs/workspace-persistence.md) | Snapshot schema, API, migrations, setup and security boundaries |
| [ADR 0013](docs/adr/0013-local-workspace-persistence.md) | Local-first repository and adapter trade-offs |
| [Network analytics](docs/network-analytics.md) | Graph construction, algorithms, experiment and map overlay |
| [ADR 0012](docs/adr/0012-schematic-network-graph.md) | Schematic graph and provenance boundaries |
| [Temporal intelligence](docs/temporal-intelligence.md) | Evidence-year ledger, fictional schedules, playback and provenance |
| [ADR 0011](docs/adr/0011-temporal-evidence.md) | Dated evidence and scenario time boundaries |
| [Scenario comparison](docs/scenario-comparison.md) | Snapshot compatibility, presets, sensitivity and JSON replay |
| [ADR 0010](docs/adr/0010-scenario-comparison.md) | Detached comparison snapshots and bounded sensitivity |
| [Economic simulation](docs/simulation-engine.md) | Model equations, units, assumptions, fixture and replay contract |
| [ADR 0009](docs/adr/0009-versioned-simulation.md) | Versioned economics model and snapshot boundaries |
| [Corridor editor](docs/corridor-builder.md) | Authoring, constraints, assumptions, source boundaries and tests |
| [ADR 0008](docs/adr/0008-corridor-authoring.md) | Draft/commit state and renderer picking contract |
| [Transportation network specification](docs/transportation-networks.md) | Rail, ferry and port evidence, filters, capacity semantics and sources |
| [ADR 0007](docs/adr/0007-transport-evidence.md) | Curated transport trust boundaries |
| [Energy network specification](docs/energy-networks.md) | Dated public-source records, filtering, capacity and schematic geometry |
| [ADR 0006](docs/adr/0006-energy-evidence.md) | Curated evidence and capacity trust boundaries |
| [Country intelligence](docs/country-intelligence.md) | WDI sources, units, coverage, comparison and overlay semantics |
| [ADR 0005](docs/adr/0005-country-snapshot.md) | Country provider and observation boundaries |
| [Infrastructure asset contract](docs/infrastructure-assets.md) | GeoJSON schema, validation, evidence and spatial calculations |
| [ADR 0004](docs/adr/0004-asset-catalog.md) | Shared catalog and trust boundary |
| [Globe engine](docs/globe-engine.md) | Rendering lifecycle, camera, performance constraints and fallback |
| [ADR 0003](docs/adr/0003-three-globe.md) | Why WebGL and local cartography |
| [ADR 0002](docs/adr/0002-scenario-boundaries.md) | Why simulation logic is independent and deterministic |
| [Contributing](CONTRIBUTING.md) | Development and review workflow |
| [Security](SECURITY.md) | Reporting, privacy and supply-chain boundaries |
| [Changelog](CHANGELOG.md) | Release changes |

## Project layout

```text
app/                    Next.js layout, metadata, route and global styles
src/components/         Workspace, map rendering, reusable controls
src/domain/             Typed asset catalog, validators, spatial and scenario calculations
src/geospatial/         WebGL engine, textures and pure sphere math
src/styles/             Semantic design tokens
tests/                  Unit and browser tests
docs/                   Design, data methodology, roadmap, ADRs
.github/workflows/      Continuous integration
```

See the roadmap for future geospatial, simulation, and backend features. Actual datasets, model formulas, accuracy and performance must be documented as they are implemented.

## Data notice

Natural Earth public-domain geographic data is distributed by the world-atlas package. Country boundaries are generalized for visualization and do not communicate a political position. Reference hub coordinates are approximate illustrative points. Illustrative routes are not verified existing or planned assets; curated energy and transportation facts are dated public-source observations with schematic geography; imported claims and source metadata are explicitly unverified. Country indicators are attributed to World Bank WDI, CC BY 4.0, with explicit dates and source links. See [data methodology](docs/data-methodology.md) for details.

A project software license has not been selected; rights in third-party packages and data remain governed by their respective terms.
