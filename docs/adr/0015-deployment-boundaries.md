# ADR 0015 — Public demo isolation and operational readiness

Status: Accepted (Phase 14).

## Context

ATLAS has durable local workspaces, scoped anonymous sessions and a static-rendered interactive frontend. Anonymous ownership is not production authentication. Publishing a portfolio demonstration must not unintentionally expose local data or imply shared authenticated workspace service.

## Decision

Separate runtime public demo mode (no database) from local-only persistence. Reject incompatible public configuration before database opening; allow only literal loopback hosts and the configured port for workspace requests. Require same-origin mutations, check fetch metadata, enforce bounded process-local request windows, byte/time limits, correlation IDs and sanitized diagnostic events. Expose independent health and readiness probes. Provide distinct local and demo Compose configurations, require HTTPS proxy for external access, and gate high-severity runtime dependency advisories in CI.

Use an enforced same-origin CSP and other defensive browser headers; retain inline script/style allowances required by the static Next hydration and existing style attributes. Production excludes unsafe-eval. A stricter per-response nonce approach would require dynamic rendering and an explicit cache/architecture change. HSTS belongs to the actual HTTPS deployment edge, not the local HTTP app.

## Consequences and alternatives

Public visitors can explore, author and export locally but cannot persist workspaces server-side. The local mode remains firewalled, not authenticated; IP spoofing prevention and distributed quotas are not claimed. A shared authenticated database, external identity, TLS edge and distributed rate limiter are deferred. Static CSP is defense in depth and not a complete XSS mitigation. Docker manifests are supplied but hosting is not provisioned. See [deployment guide](../deployment.md).
