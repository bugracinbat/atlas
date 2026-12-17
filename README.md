# ATLAS

**The world, interconnected.**

ATLAS is an open-development global infrastructure and economic scenario explorer. Its map-first interface is designed to help users understand geographic connections, construct transparent hypothetical infrastructure scenarios, and eventually compare their implications.

> Phase 1 — v0.1.0: a working, responsive application shell with a local cartographic preview and a deliberately narrow deterministic throughput model. ATLAS is not a live infrastructure database, an economic forecast, or a routing tool.

## Workspace preview

![ATLAS desktop workspace showing the hypothetical Trans-Caspian corridor](docs/screenshots/desktop.webp)

[View the mobile workspace](docs/screenshots/mobile.webp). Captured from the actual Phase 1 production build.

## Explore the foundation

- Switch between regional Mercator and global orthographic projections.
- Enable or disable illustrative energy, rail, maritime, hub and boundary layers.
- Search geographic reference hubs, then inspect their location and country.
- Adjust annual capacity and utilization, apply the inputs and see calculated throughput and unused capacity.
- Select an illustrative scenario year; it labels the scenario and does not change the model.
- Collapse the layer and scenario panels; use the same workflow on mobile.

The reference map uses bundled Natural Earth country data rather than a remote basemap service. Every drawn connection is hypothetical, including links between real cities. No account, API key or paid map service is required.

## Quick start

Requirements: Node.js 24 (see `.nvmrc`; Node.js 22+ is supported), npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000.

```sh
npm run check                 # ESLint, TypeScript, unit tests, production build
npx playwright install chromium
npm run test:e2e              # desktop, mobile, and baseline axe scans
```

The E2E suite starts the production server; build first. If Chromium is already installed, set `CHROMIUM_PATH` to its executable.

## Architecture at a glance

```mermaid
flowchart LR
  A[Next.js App Router] --> W[Client workspace]
  W --> U[Reusable controls and design tokens]
  W --> M[Canvas map preview]
  W --> S[Pure scenario domain]
  M --> N[Bundled Natural Earth TopoJSON]
  M --> D[Reference hubs and hypothetical links]
  S --> R[Deterministic results]
```

| Concern | Current implementation |
| --- | --- |
| Application | Next.js App Router, React, TypeScript |
| Cartography | D3 geographic projections, Canvas 2D, TopoJSON |
| Styling | CSS custom properties, responsive grid, Lucide icons |
| Model | Pure typed capacity and utilization calculation |
| Quality | ESLint, strict TypeScript, Vitest, Playwright, axe-core |
| CI | GitHub Actions: quality and browser jobs |

No backend, authentication, spatial database, 3D terrain, or persisted scenarios exist yet. These are future milestones, not claims about the current build.

## Documentation

| Document | Purpose |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | Boundaries, data flow, rendering, state and evolution |
| [Design system](docs/design-system.md) | Design tokens, components, interaction and accessibility |
| [Data sources and methodology](docs/data-methodology.md) | Provenance, assumptions and limits |
| [Roadmap](docs/roadmap.md) | Phased development plan |
| [ADR 0001](docs/adr/0001-map-preview.md) | Why the foundation uses a local Canvas map |
| [ADR 0002](docs/adr/0002-scenario-boundaries.md) | Why simulation logic is independent and deterministic |
| [Contributing](CONTRIBUTING.md) | Development and review workflow |
| [Security](SECURITY.md) | Reporting, privacy and supply-chain boundaries |
| [Changelog](CHANGELOG.md) | Release changes |

## Project layout

```text
app/                    Next.js layout, metadata, route and global styles
src/components/         Workspace, map rendering, reusable controls
src/domain/             Typed reference data and deterministic calculations
src/styles/             Semantic design tokens
tests/                  Unit and browser tests
docs/                   Design, data methodology, roadmap, ADRs
.github/workflows/      Continuous integration
```

See the roadmap for future geospatial, simulation, and backend features. Actual datasets, model formulas, accuracy and performance must be documented as they are implemented.

## Data notice

Natural Earth public-domain geographic data is distributed by the world-atlas package. Country boundaries are generalized for visualization and do not communicate a political position. Reference hub coordinates are approximate illustrative points. Routes are not verified existing or planned assets. See [data methodology](docs/data-methodology.md) for details.

A project software license has not been selected; rights in third-party packages and data remain governed by their respective terms.
