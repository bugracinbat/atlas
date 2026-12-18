# ADR 0014 — Adaptive analytical execution and bounded rendering

Status: Accepted (Phase 13).

## Context
ATLAS processes a bounded but potentially 2,000-position imported dataset alongside authored corridors. The original graph model was synchronous. Small graphs and 40-year simulations are cheap; larger graphs can interrupt the interaction thread. Renderer recovery and storage failures must not discard committed work.

## Decision
Use one pure analysis contract and a module Web Worker for visible geometry with at least 256 positions. Keep small queries direct; terminate superseded requests and use a timeout/error fallback. Avoid stale graph displays, paginate degree rows and keep worker payloads limited by existing validation. Retain on-demand WebGL rendering, deduplicate geometry/path updates and coalesce Canvas redraws. Isolate renderer errors and keep explicit storage retry semantics. Enforce an initial route gzip budget, publish repeatable CPU benchmarks and test functional recovery.

## Alternatives
Always use a worker (startup/serialization overhead on every small change); always compute synchronously (larger CPU work blocks interaction); remote computation (adds privacy, latency and hosting costs); increase dataset bounds (not justified without further performance validation).

## Consequences
Worker construction and structured cloning add latency and memory overhead for large requests. Worker failure still requires bounded synchronous computation. Benchmarks are workload measurements, not proof of a general speedup. Native select controls still contain all eligible endpoints. No paid services or new dependencies. See [performance methodology](../performance.md).
