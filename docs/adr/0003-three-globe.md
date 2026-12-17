# ADR 0003: Client-only Three.js globe with local cartography

- Status: accepted
- Context: Phase 2 requires real 3D camera interaction, geographic overlays and picking without API keys or reliance on a paid map service. The Phase 1 map must remain available on unsupported devices.
- Decision: Use Three.js WebGLRenderer and OrbitControls with a shaded unit sphere, Natural Earth-derived local textures and great-circle route geometry. Lazy-load the renderer, keep the existing Canvas regional projection and use an orthographic 2D fallback when WebGL cannot initialize or is lost.
- Alternatives: CesiumJS (excellent geographic/terrain functionality, but provider and terrain decisions are premature); globe.gl (convenient higher-level API but less direct control over the render lifecycle); static imagery (does not implement real 3D interaction).
- Consequences: Fine-grained render scheduling, marker selection and lifecycle ownership; no external tile or account requirements. ATLAS owns its camera/texture math and must test it. It is not a full terrain GIS, so measured elevation, high-resolution imagery and physical route precision require later decisions.
