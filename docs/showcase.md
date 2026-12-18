# ATLAS portfolio showcase

[Launch the live interactive demo](https://bugracinbat.github.io/atlas/) · [Watch the 30-second product walkthrough](media/atlas-walkthrough.mp4) · [Technical case study](case-study.md)

[![ATLAS social preview](../public/atlas-social-preview.png)](https://bugracinbat.github.io/atlas/)

The walkthrough is a silent, captioned montage of actual screens captured from the validated static production export corresponding to the initial public deployment. It is not a mockup, a real infrastructure project proposal, or a live economic forecast. The public site was independently loaded and the guided scenario verified on December 18, 2026.

## Demonstrate the project in five minutes

1. Load the guided fictional Caspian experiment; point out the explicit replacement confirmation and evidence labels.
2. Rotate the WebGL globe, switch to the regional renderer, and show the timeline's fictional milestones.
3. Omit the fictional Aktau–Tashkent link. The selected schematic path changes from 1,501.81 km to 2,163.65 km.
4. Inspect the economic engine's explicit inputs and baseline NPV ($417.82 million synthetic output); compare optimistic and pessimistic scenarios.
5. Export the versioned JSON and explain why the public deployment never accesses a database.

Reproduce the metrics with `npm ci && npm run demo:metrics`. See [flagship walkthrough](flagship-demo.md) for assumptions, limits and exact outputs.

## Technical discussion points

| Topic | Implementation to inspect | Trade-off to discuss |
| --- | --- | --- |
| Cross-renderer consistency | `src/components/atlas-workspace.tsx`, `src/geospatial/` | Shared derived state; WebGL and Canvas have different capabilities. |
| Graph computation | `src/domain/network.ts`, `src/hooks/use-network-analysis.ts` | Exact vertex equality enables deterministic schematic topology; it is not a real routing engine. |
| Worker lifecycle | `src/workers/network.worker.ts` | Larger inputs run asynchronously with cancellation and a fallback; concurrency is only worthwhile above a threshold. |
| Reproducible economics | `src/domain/simulation.ts`, `src/domain/comparison.ts` | Inputs and model version are explicit; simplified constant-volume cash flow is not a market forecast. |
| Persistence boundaries | `src/domain/workspace.ts`, `src/server/workspace-repository.ts` | Canonical input snapshots and revisions; local SQLite is deliberately not a production multi-tenant store. |
| Public deployment | `scripts/build-pages.mjs`, `.github/workflows/pages.yml` | Staged static export omits server routes; the full Next.js server remains available locally. |
| Quality | `tests/`, `.github/workflows/ci.yml` | Unit/integration tests, browser tests, accessibility checks, bundle limits and deployment smoke checks. |

## Repository display setup (owner)

- **Description:** Interactive geospatial intelligence and economic scenario simulator built with React, TypeScript and Three.js.
- **Website:** https://bugracinbat.github.io/atlas/
- **Topics:** react, typescript, nextjs, threejs, geospatial, data-visualization, graph-algorithms, web-workers, simulation, playwright
- **Social preview:** [atlas-social-preview.png](../public/atlas-social-preview.png) (1280 × 640). Download the PNG and upload it via repository **Settings → General → Social preview**.
- Pin ATLAS to the GitHub profile if it is among the owner's preferred portfolio projects.

These settings are separate from repository code and must be applied by the account owner. The deployed site itself receives social metadata from Next.js.

## Portfolio positioning

ATLAS is an independent portfolio project built through iterative, AI-assisted development and reviewed pull requests. It demonstrates engineering architecture, rather than claiming production business impact or employment experience.

The project uses schematic geographic evidence and hypothetical inputs. Data limitations are documented in [data methodology](data-methodology.md). Avoid confidential imports into the public demonstration.
