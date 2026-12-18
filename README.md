# ATLAS

**The world, interconnected.**

[**Launch the public demo**](https://bugracinbat.github.io/atlas/) · [30-second product walkthrough](docs/media/atlas-walkthrough.mp4) · [Technical case study](docs/case-study.md)

[![ATLAS CI](https://github.com/bugracinbat/atlas/actions/workflows/ci.yml/badge.svg)](https://github.com/bugracinbat/atlas/actions/workflows/ci.yml)

ATLAS is an interactive infrastructure intelligence and economic scenario explorer. Construct hypothetical corridors, inspect dated evidence, analyze schematic connectivity and compare reproducible economic outcomes in a single map-first workspace.

[![ATLAS — infrastructure intelligence, real WebGL globe displaying a fictional Caspian link](public/atlas-social-preview.png)](https://bugracinbat.github.io/atlas/)

[View the full production workspace](docs/screenshots/flagship.webp)

[Guided demo](docs/flagship-demo.md) · [Technical case study](docs/case-study.md) · [Architecture](ARCHITECTURE.md) · [Documentation](docs/index.md) · [v1.0 release notes](docs/release-notes-v1.0.0.md)

## Experience ATLAS

Open the [live website](https://bugracinbat.github.io/atlas/), select **Load guided demo** and confirm. No installation or account is needed. The public website is session-only; the local build supports optional SQLite persistence.

| Capability | What you can do |
| --- | --- |
| Geospatial intelligence | Explore 3D WebGL and 2D regional/orthographic maps, dated country indicators, energy and transport references. |
| Infrastructure authoring | Draw hypothetical corridors, set lifecycle milestones, import validated GeoJSON and inspect provenance. |
| Network experiments | Inspect graph connectivity, shortest schematic paths, bridges and cycles; omit a hypothetical link and compare. |
| Economics | Run versioned cash-flow calculations with explicit input units, NPV, payback, sensitivity and JSON export. |
| Workspace management | Save and restore committed work locally using optional SQLite; public mode remains database-free. |

## Quick start

Node.js 24 (see `.nvmrc`), npm; no account, API key or paid basemap is required.

```sh
npm ci
npm run dev
```

Open http://localhost:3000, choose **Load demo**, and confirm. Follow the five steps to inspect the map, timeline, network experiment, economics and comparison.

[Default workspace](docs/screenshots/desktop.webp) · [Mobile guide](docs/screenshots/mobile.webp) · [Mobile globe](docs/screenshots/flagship-mobile-map.webp) · [Network analysis](docs/screenshots/flagship-network.webp) · [Comparison](docs/screenshots/flagship-comparison.webp)

The guided example uses a deliberately fictional Aktau–Tashkent rail link. Its geometry, demand, costs and milestones are assumptions, not a real project or forecast.

For local persistent workspaces:

```sh
ATLAS_DEPLOYMENT=local ATLAS_DB_PATH=.atlas/workspaces.sqlite npm run dev -- --hostname 127.0.0.1
```

For an isolated public demo:

```sh
npm run build
ATLAS_DEPLOYMENT=public npm run start
```

For a database-free static portfolio deployment, see [GitHub Pages](docs/github-pages.md).

See [deployment and operations](docs/deployment.md) for Docker, security boundaries, probes and recovery. Public mode refuses persistence. Do not expose the local storage API to the internet.

## Architecture

```mermaid
flowchart LR
  U[React workspace] --> A[Validated assets and dated evidence]
  U --> T[Timeline and corridor authoring]
  A --> G[Derived network graph]
  T --> G
  G --> W[Adaptive analysis worker]
  A --> R[WebGL / Canvas renderers]
  W --> R
  T --> E[Pure versioned economics]
  E --> C[Scenario comparison]
  U --> S[Canonical workspace snapshot]
  S --> P[Optional local API / SQLite]
```

Next.js App Router, React, TypeScript, Three.js, D3 geographic projections, TopoJSON, Canvas, Node SQLite, Vitest, Playwright and axe-core. Pure domain modules own validation and computations; renderers consume shared derived data; optional persistence stores canonical inputs rather than trusting derived results.

## Quality and reproducibility

```sh
npm run check
npm run demo:metrics
npm run benchmark
npm run smoke:deployment
npm run audit:production
npx playwright install chromium
npm run test:e2e
```

Build before running browser tests. Set `CHROMIUM_PATH` to an existing Chromium executable if needed. CI runs quality and browser jobs. The initial-route gzip budget is enforced; see [performance and reliability](docs/performance.md).

## Engineering documentation

- [Portfolio showcase and technical walkthrough](docs/showcase.md) — live demo, media, engineering discussion and setup.
- [Technical case study](docs/case-study.md) — problem, architecture, trade-offs and measured demo outcomes.
- [Full documentation index](docs/index.md) — data, algorithms, design system, deployment and architecture decision records.
- [Roadmap](docs/roadmap.md) · [Release checklist](docs/release-checklist.md) · [Changelog](CHANGELOG.md).
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md).

## Data notice

Natural Earth public-domain geographic data is distributed by the world-atlas package. Country boundaries are generalized for visualization and do not communicate a political position. Reference hub coordinates are approximate illustrative points. Illustrative routes are not verified existing or planned assets; curated energy and transportation facts are dated public-source observations with schematic geography; imported claims and source metadata are explicitly unverified. Country indicators are attributed to World Bank WDI, CC BY 4.0, with explicit dates and source links. See [data methodology](docs/data-methodology.md) for details.

A project software license has not been selected; rights in third-party packages and data remain governed by their respective terms.
