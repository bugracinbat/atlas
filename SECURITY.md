# Security

## Supported deployment boundary

ATLAS is an analytical portfolio application, not a secure multi-tenant infrastructure platform. Public demo mode deliberately disables server persistence. Optional SQLite workspaces are supported only on a private, loopback-bound local installation. Anonymous session cookies scope records, not accounts or authenticated identity. Never expose local persistence through a public proxy.

Report vulnerabilities privately to the repository owner via GitHub private vulnerability reporting if enabled; otherwise request a private channel. Please include version, reproduction, and impact without including personal workspace data, secrets or exploitation against a third party.

## Threat model and controls

- Imports are bounded by bytes, features, positions and metadata; only validated hypothetical or unverified user imports enter the catalog. No imported claims become curated evidence. Source URLs from imports are plain text, not fetched or executed.
- Financial calculations and graph operations are bounded and deterministic; the worker receives geometry, not credentials, and never uses remote services. Downloads are local; no automatic persistence.
- The workspace API validates deployment mode, exact loopback Host/port, supplied Origin and browser fetch metadata. It ignores forwarded host/IP. Session cookie is random, HTTP-only, SameSite Strict, Secure on HTTPS; only its hash is stored. Database ownership, parameterized statements, revision checks, quotas, 512 KiB streaming byte limit, 5-second body deadline and bounded process-local rate limiting are enforced.
- Public mode with ATLAS_DB_PATH set returns unready and refuses storage without opening the database. Private local binding and host firewall remain necessary; Host headers do not authenticate arbitrary API clients.
- Enforced Content Security Policy limits scripts, assets, connections and workers to the same origin (image data/blob allowed), blocks embedded frames and objects. Static Next hydration and existing style attributes require inline script/style allowances; production excludes unsafe-eval. Additional no-sniff, frame deny, no-referrer and permissions headers reduce browser attack surface.
- Actual public TLS, HSTS, request limits and network-level traffic protections belong at the deployment's reverse proxy. No production authentication or distributed rate limiting is implemented.
- JSON request logs intentionally contain only controlled metadata. Keep SQLite, backup files, logs and environment files out of version control and accessible only to the local operator.
- Lock dependencies; CI gates high/critical advisories in production dependencies, and the build/test pipeline verifies the PostCSS override. Advisory scans are point-in-time checks, not a guarantee of security.

For setup, threat-model decisions, backup and release checks see [deployment and operations](docs/deployment.md), [workspace persistence](docs/workspace-persistence.md) and [ADR 0015](docs/adr/0015-deployment-boundaries.md).
