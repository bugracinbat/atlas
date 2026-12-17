# Changelog

## 0.2.0 — Globe engine
- Three.js WebGL sphere with Natural Earth 1:50m cartographic textures, atmospheric rim and hypothetical curved route overlays.
- Orbit with pointer/touch/keyboard, synchronized camera zoom, focus selected hubs and reset.
- Lazy-loaded renderer, bounded resolution, on-demand drawing, lifecycle cleanup and 2D fallback when WebGL is unavailable or lost.
- Sphere geometry unit tests, WebGL camera and fallback browser tests, updated screenshots and architecture documentation.

## 0.1.0 — Foundation
- Map-first ATLAS workspace, responsive layouts and semantic visual tokens.
- Local Natural Earth regional and orthographic projection previews, layer controls, zoom and hub search.
- Clearly hypothetical route geometry and illustrative scenario year label.
- Deterministic capacity and utilization model with draft/apply state.
- Unit, desktop/mobile E2E and baseline accessibility tests; GitHub Actions workflow.
- Architectural decisions, design system, data methodology and phased roadmap.
