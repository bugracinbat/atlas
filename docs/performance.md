# Performance and reliability

Phase 13 preserves the same deterministic network and economic models while changing how the browser schedules, renders and recovers work.

## Adaptive analytical execution

- Visible assets with fewer than 256 LineString positions use direct memoized analysis. Larger visible catalogs use a dedicated module Web Worker for graph construction, connectivity, bridge counts, Dijkstra paths and hypothetical omissions.
- The worker and direct path share `analyzeNetwork` in `src/domain/network-analysis.ts`; graph and Map data are structured-cloned, not JSON serialized. A request owns its worker. Changing a dependency terminates the previous worker and hides superseded results/highlights, including when the catalog becomes small again.
- Worker creation failure, message error or an 8-second deadline falls back to the same synchronous, bounded calculation. No network service is involved. The UI indicates pending/fallback/error state rather than presenting outdated routes.
- Degree tables render no more than 50 data rows per page, with accessible previous/next controls. All vertices remain available. Search, selected feature length/anchor and option collections are memoized by their actual dependencies.
- Simulations are bounded to 40 annual rows and remain synchronous. Worker launch and structured cloning may cost more than small calculations.

## Renderer lifecycle and recovery

Globe frames are requested only for changes, resized canvases or camera animation. Equivalent asset/path inputs do not rebuild geometry; zoom does not recreate asset buffers. The 2D canvas coalesces resize and prop redraws into animation frames and only reallocates the backing store when pixel dimensions change. Context loss and render exceptions fail once and switch to the functional 2D map; an isolated React error boundary protects the rest of the workspace. Retry 3D constructs a new engine. Existing explicit disposal cancels frames and releases geometry/material/texture resources.

Browser automation verifies idle draw count, no geometry rebuild on zoom, simulated WebGL context loss with committed model preservation and recovery. These are behavioral resource checks, not an exhaustive GPU memory/leak audit.

Storage requests have an eight-second client deadline. A failed read allows explicit refresh; a failed write is never automatically resubmitted because the database may already have committed it. The analytical state remains in memory. Local SQLite remains optional.

## Reproducible measurements

Run with Node 24 and the locked dependencies:

```bash
npm ci
npm run benchmark
npm run build
npm run check:bundle
npm run test:e2e
```

Vitest CPU benchmark on the development runner (Node 24.24.0, Linux x86-64, synthetic fixture; concurrent build load possible). One run, December 18, 2026:

| Workload | Mean | p99 | Samples |
| --- | ---: | ---: | ---: |
| Bundled catalog graph | 0.0254 ms | 0.1379 ms | 19,715 |
| 2,000-position synthetic rail graph, connectivity and end-to-end path | 8.9551 ms | 29.9088 ms | 56 |
| 40-year economic simulation | 0.0012 ms | 0.0026 ms | 402,350 |

The maximum import fixture has 2,000 vertices and 1,999 segments; the test also verifies the structured-cloned result is identical to the direct result. Measurements cover pure CPU calculations, not browser end-to-end latency, worker startup, transfer time, GPU rendering or network I/O. Times are illustrative (not a speedup comparison), hardware dependent, and not flaky CI assertions. The worker removes expensive graph computation from the UI thread, not the cost of rendering, transferring or parsing data.

## Regression budget

`check:bundle` measures unique initial JavaScript files for the App Router root page from the production manifest, gzip-compressed individually. Phase 12 baseline: 201,988 bytes; Phase 13 measured: 203,616 bytes (+1,628 bytes / +0.81%); budget: 225,280 bytes (220 KiB). This is an actual enforced CI check, not a Lighthouse score. Lazy Three.js, worker chunks, CSS, fonts and network payloads are excluded. The app's interactive load still includes those resources; no end-user performance claim is made based solely on this metric.

CI runs the full desktop/mobile suite including background worker execution, worker failure, stale calculation replacement, pagination, WebGL recovery, storage recovery and automated baseline accessibility. Lighthouse, field Core Web Vitals, heap profiling and real mobile/GPU performance remain future measurement work.
