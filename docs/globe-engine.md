# Globe engine

ATLAS now renders a real 3D sphere through Three.js WebGL, while retaining the Canvas 2D map. It does not include measured terrain, satellite imagery, live data, or a geodetic ellipsoid.

## Render pipeline
1. Load the client-only globe module on demand using Next.js dynamic import.
2. Convert bundled Natural Earth 1:50m topology into equirectangular textures. Land/ocean fill, graticule and decorative texture provide map context. Draw country boundaries as a separate transparent texture.
3. Render a shaded sphere, atmosphere rim, typed point markers and dashed great-circle links. Occlusion and picking use the sphere geometry, not a flat screen-distance approximation.
4. Map camera interaction into OrbitControls, synchronizing React zoom state.
5. Queue a frame on change, resize or a short focus tween. Dispose geometries, materials, textures, controls, listeners and scheduled frames on unmount.

```mermaid
flowchart LR
  A[Workspace] --> B[Globe viewport]
  A --> F[2D fallback]
  B --> C[WebGL engine]
  C --> D[Sphere math]
  C --> E[Local geographic textures]
  C --> B
  B --> A
```

## Geometry and camera
Longitude/latitude are decimal degrees. The sphere has a unit radius; longitude zero maps to +X, north pole to +Y, longitude 90 east to -Z. This orientation matches Three's SphereGeometry UVs and the equirectangular texture. Links use spherical great-circle interpolation, not real transport paths. Globe camera constraints use horizontal and vertical field of view to frame the sphere on narrow screens.

- Pointer/touch drag rotates the globe; wheel/pinch zooms.
- Focus the canvas and use arrow keys to rotate. The zoom buttons are keyboard-operable independently of the canvas.
- Select an asset in search or the inspector to focus the camera. Visible points and lines may also be selected by pointer.
- Reset restores the corridor-facing globe orientation and baseline zoom without leaving the current renderer.
- Focus tween is bypassed when reduced motion is requested.
- The regional 2D map remains selectable; unsupported WebGL, shader errors or context loss activate a labeled orthographic fallback with retry.

## Rendering safeguards
- 2,048 × 1,024 texture resolution cap; separate boundary and thematic indicator textures.
- Device pixel ratio capped at 1.5 for WebGL.
- Shared marker geometry and evidence-based materials, bounded import positions, angularly sampled great-circle segments. Unchanged asset objects survive filter updates; removed geometries are disposed.
- Event-driven rendering rather than a permanent animation loop.
- Client-only code splitting; no remote map provider or access token.
- Resize observer and explicit disposal; renderer cleanup on projection changes.

These are engineering constraints, not measured FPS claims. Software-rendered Chromium is used in automated tests; hardware/mobile GPU benchmarking and long-session memory profiling remain future work.

## Accessibility and tests
The canvas describes controls and the hypothetical status; hub search and scenario list are available as standard DOM controls. Tests assert camera state, zoom, route layer UI controls, asset selection, responsive layout and fallback when WebGL cannot be acquired, plus baseline axe scans. Geometry tests cover orientation, radius, antimeridian interpolation, fit and validation. Automated checks are not a full manual accessibility audit.

## Source and limitations
Natural Earth generalized data is redistributed via world-atlas. Decorative shading is not observed terrain. The globe is a unit sphere, so it is not a precision GIS measurement system. Future phases may evaluate licensed terrain tiles, geodesic calculations and validated assets if they serve product needs.

## Country picking and thematic layers
Country mode uses raycast intersection with the unit sphere then spherical containment in local 1:110m geometry; Canvas uses inverse projection with orthographic disk exclusion. An explicit mode avoids competing asset and polygon targets. Overlay colors and selected outline are drawn to a separate transparent texture, reused and disposed with the other textures. Both renderers consume the same fixed bins and numeric country IDs.

## Energy styling
The shared asset-style registry distinguishes sourced operational schematics (green solid), sourced planned schematics (blue dashed), hypothetical and unverified assets. WebGL reuses per-style materials and disposes them with the engine; Canvas uses the corresponding line dashes and color. All filters are applied upstream of rendering.


Both renderers receive the same filtered transport list. Regional port references and corridor lines are schematic and do not support navigation or surveyed distance estimates.

Waypoint picking takes priority over asset selection only in explicit authoring mode. 3D raycasts Earth; 2D inverts the projection and rejects off-globe points. Temporary draft markers and lines use separate IDs and cannot be selected from the asset catalog.
