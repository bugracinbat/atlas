# ADR 0001: Local cartographic preview for Phase 1
- Status: accepted
- Decision: Use D3 geographic projections and Canvas 2D with bundled Natural Earth TopoJSON for the initial workspace. Defer the real 3D engine to Phase 2.
- Context: Design and interaction should be reviewable without a hosted map account, remote tiles, credentials or unverified infrastructure datasets.
- Alternatives: CesiumJS immediately (more realistic but adds camera, terrain, asset and token decisions); static image (simple but cannot faithfully expose projection/layer interactions).
- Consequences: Geographic outlines are locally displayed and interactive; projection and layers can be tested without external network services. This is not a 3D globe or a high-resolution basemap. The renderer remains isolated behind a typed component interface.
