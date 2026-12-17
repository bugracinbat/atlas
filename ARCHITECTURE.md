# Architecture

## Goals
ATLAS separates an interactive geographic workspace from domain modeling, scenario evaluation and (eventually) server-side spatial storage. A reviewer should be able to inspect model assumptions without understanding rendering implementation.

## Phase 1 boundaries

| Module | Responsibility | Dependencies |
| --- | --- | --- |
| `app/` | Server-rendered application entry point and metadata | Next.js |
| `src/components/atlas-workspace.tsx` | Accessible interactive orchestration | React, domain, UI, map |
| `src/components/ui.tsx` | Reusable section heading, status badge, labeled toggle/range/icon button | React |
| `src/components/map-preview.tsx` | Draw projected geography and reference links, pointer selection | Canvas, d3-geo, topojson-client |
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
The map is a Canvas 2D preview, not terrain or a WebGL scene. It uses locally bundled generalized geography and draws only on prop changes or observed resize; pixel density is capped at 2 to limit backing-store size. Orthographic view represents a projected globe, not 3D rendering. Geographic points use longitude/latitude in decimal degrees. Layer settings, selected hub, projection, zoom, input and applied model values are local state. No persistence, network requests or background simulation service is required.

The canvas has an accessible description; the same reference hubs are available in the DOM search results, and hub selection is not pointer-only. The viewport is a responsive grid with stacked panels on narrow screens. Focus states, accessible switch names, explicit range labels and reduced-motion preferences are implemented.

## Proposed evolution
Phase 2 should evaluate CesiumJS or other real globe technologies behind a renderer boundary. Desired capabilities include actual 3D camera controls, terrain, and geographic picking. Later phases should introduce verified datasets with version, license, observation date and asset status. Domain modeling should remain independent of rendering and transport. A PostGIS API and background processing may be introduced once dataset size and persistence requirements justify their complexity.

Target execution flow (not implemented):
1. Validate and normalize source data.
2. Persist spatial features and provenance.
3. Query visible geographic bounds.
4. Build a typed scenario graph from infrastructure assets and user assumptions.
5. Execute versioned deterministic models.
6. Return results alongside assumptions, limits, and uncertainty.

Avoid coupling a calculation to a particular UI selection, importing server-only data into client components, or using AI-generated numbers as source data.

## Limitations
The current preview has no authoritative asset status, real path geometry, snapping, drag-to-pan, geographic distance model, costs, uncertainty estimates, or real-time feed. The year slider is a label only. It is intentionally honest and extensible rather than prematurely complex.
