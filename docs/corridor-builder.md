# Corridor editor · Phase 7

ATLAS now separates user-authored hypothetical connections from the curated catalog and imported data. A corridor represents a geographic concept made from ordered WGS84 waypoints, not surveyed or navigable infrastructure.

## Workflow

1. Open **Hypothetical corridors** under the map and select **New corridor**.
2. Provide a corridor name and infrastructure type (rail, maritime or energy).
3. Add waypoints with **Add points from map** (tap the globe or regional map), **Add city** (bundled approximate city reference), or **Add coordinates** (keyboard accessible).
4. Edit longitude and latitude as decimal degrees, move vertices up/down, or remove them. When map picking is active, a banner links back to the editor; ordinary globe drag remains rotation.
5. Inspect the schematic surface length. Optionally provide both assumed annual capacity and utilization; record notes.
6. **Save corridor** commits the draft to this browser session. **Cancel draft** discards changes. Edit or delete a saved corridor from its list. Saved features appear in the infrastructure catalog and have amber hypothetical evidence styling.

## Model

`src/domain/corridors.ts` defines the draft and validated corridor records, numeric and coordinate parsing, explicit optional assumptions, preview conversion, and the saved asset adapter. A draft is held separately from committed corridors in the workspace. Map previews have a separate ID namespace and are never searchable/pickable catalog features. A single valid waypoint is shown as a marker; a line only appears when all vertices pass validation.

| Field | Contract |
| --- | --- |
| Name | 1–80 plain-text characters |
| Infrastructure type | Rail, maritime, energy |
| Waypoints | 2–32 ordered WGS84 longitude/latitude pairs |
| Longitude / latitude | −180…180 / −90…90; finite decimal numbers (optional scientific notation) |
| Consecutive positions | Distinct, non-antipodal (within 1 metre tolerance); insert intermediate point for ambiguous great circle |
| Assumptions | Both absent, or capacity 0–1000 and utilization 0–100% |
| Units | Mt/year (mass) or bcm/year (gas volume; energy only) |
| Notes | Optional plain text, up to 300 characters |
| Session limit | 20 saved corridors |

Map clicks are rounded to four decimal places for editing; manually entered coordinates retain numeric precision after saving and re-editing. Geometry uses shortest spherical arcs between vertices. Antimeridian crossings are valid. No geocoding, land/sea suitability or network routing validation is implied.

## Rendering and trust

The WebGL picker intersects an Earth sphere before asset picking in explicit waypoint mode; drag/pinch do not add vertices. The 2D renderer inverts the active geographic projection, rejecting off-globe/invalid positions. Both receive a common draft preview list. Draft markers and lines are visible regardless of other layer filters, and are counted separately from catalog features. Saved corridors obey normal layer and evidence filtering; saving enables their layer and resets evidence and energy filters. While editing, the existing saved corridor remains unchanged until Save. The editor's list exposes hidden saved items.

All user-created corridors remain hypothetical, with a session-scoped identifier and source label. Imported data cannot create trusted scenario identities. No new backend, persistent storage or network access is required; refresh discards drafts and saved corridors. Assumed values remain separate from the pre-existing illustrative scenario sliders and all sourced capacity records. Phase 8 can explicitly copy a saved corridor’s assumptions into the [economic simulation](simulation-engine.md). No forecast, multimodal transfer, operational capacity or route feasibility calculation exists.

## Tests

Unit tests exercise validity constraints, antimeridian behavior, round-trip precision, optional assumptions, evidence trust, and preview identity. Desktop/mobile E2E covers the draft–save–edit–cancel–delete lifecycle, preview persistence across projections, map picking, layer filtering and catalog integration. Baseline workspace axe scans remain part of CI.
