# ATLAS — engineering case study

## Problem

Infrastructure scenario exploration combines complex visual state, heterogeneous geographic evidence, graph calculations and financial assumptions. ATLAS makes these concerns inspectable and reproducible without implying the underlying illustrative data is a real-world forecast.

## Engineering approach

| Challenge | Decision | Trade-off |
| --- | --- | --- |
| Interactive map across devices | Lazy WebGL globe plus Canvas regional/orthographic fallback and shared selection/filter contracts | Renderer parity requires explicit regression coverage; no measured terrain |
| Reliable analytical state | Pure typed domain functions, canonical input validation and detached versioned model runs | Stale results remain explicit rather than silently recomputing |
| Graph responsiveness | Adaptive worker, cancellation and bounded fallback; paginated vertex metrics | Exact shared vertices represent schematic topology, not geographic routing |
| Data trust | Distinguish dated sourced observations, hypothetical schedules and unverified imports | Limited coverage and no automatic trust of imports |
| Persistence | Local SQLite repository, revision checks and canonical input-only snapshots | No production multi-user storage or authentication |
| Public safety | Public demo refuses persistence, bounded HTTP controls and enforced browser policy | Local storage is intentionally restricted to loopback |

## Reproducible demonstration

The [flagship experiment](flagship-demo.md) composes corridor authoring, future lifecycle, connectivity and a deterministic model. The synthetic link changes the selected schematic path from 2,163.65 km to 1,501.81 km and cycle rank from zero to one. The economic fixture produces a baseline NPV of 417.82 million USD, versus -1,470.88 million USD in the pessimistic preset. Run `npm run demo:metrics` to reproduce these outputs. Neither is a real infrastructure estimate.

## Verification and operational discipline

- Strict TypeScript, ESLint, Vitest unit and integration tests, Next.js production build and enforced bundle budget.
- Desktop and mobile Playwright coverage, axe checks, keyboard flows, renderer recovery, persistence and demo replacement boundaries.
- Reproducible synthetic benchmark harness and recorded context in [performance documentation](performance.md); not a production latency SLA.
- Deployment probes, failure handling, runtime dependency review, explicit release gate and [operations runbook](deployment.md).

## What this demonstrates

Frontend architecture, reusable responsive UI, geospatial rendering, shared domain contracts, deterministic algorithms, worker lifecycle management, integration testing and secure deployment boundaries. The repository's incremental PR history and architecture decision records make these decisions reviewable. The project is an independent portfolio project, not a production commercial system.

## Next decisions

Production authentication and multi-tenant data storage, more comprehensive verified source ingestion and richer model uncertainty would require separate requirements, privacy analysis and validation. No hosted uptime or real-world prediction claims are made.

[Architecture](../ARCHITECTURE.md) · [Decision records](index.md) · [Roadmap](roadmap.md)
