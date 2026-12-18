# Deployment and operations

ATLAS v0.14 is a public-demo-ready application and a local-only persistent workspace, not an authenticated multi-tenant service. No host has been provisioned by this release.

## Choose a deployment mode

| Mode | Runtime configuration | Storage | Exposure |
| --- | --- | --- | --- |
| Public demo | `ATLAS_DEPLOYMENT=public`, omit `ATLAS_DB_PATH` | Offline/in-memory only | Behind an HTTPS reverse proxy |
| Local workspace | `ATLAS_DEPLOYMENT=local`, optionally set `ATLAS_DB_PATH` | Local SQLite, scoped anonymous browser cookie | Loopback only; no public proxy |

The backward-compatible default is local mode with storage disabled. Public mode with a nonempty database path fails readiness and refuses workspace operations before opening storage. Local workspace requests require a literal loopback host and configured local port; fetched cross-site requests are rejected. These are browser protections, not network identity. Do not expose local storage on a public socket or forward it through a proxy (a non-browser client can forge Host). Bind to loopback and protect the host with firewall rules. Accounts, production authentication, authorization and distributed persistence are out of scope.

### Local installation

```bash
npm ci
npm run build
ATLAS_DEPLOYMENT=local ATLAS_DB_PATH=.atlas/workspaces.sqlite npm run start -- --hostname 127.0.0.1
```

Open http://127.0.0.1:3000. If using a different port, set `ATLAS_LOCAL_PORT` to that port and pass the matching `--port` to Next. Node 24 is recommended. Development uses the same config with `npm run dev`.

Docker local setup: `docker compose up --build`. The port maps to loopback and the named data volume contains SQLite. Do not make that Compose service externally reachable.

### Public demo

```bash
npm ci
npm run check
npm run audit:production
npm run smoke:deployment
ATLAS_DEPLOYMENT=public npm run start -- --hostname 127.0.0.1
```

Or use `docker compose -f compose.public.yaml up --build`. The public Compose service has no database volume and only a loopback port mapping. Configure a separate reverse proxy on the same host to terminate HTTPS and forward public demo traffic. Configure TLS and HSTS **at the proxy**, validate the public hostname, limit request/header sizes, connections and traffic, and keep management endpoints private where possible. Do not reuse the local persistence proxy. No proxy provider, certificate, hosting account or DNS records are created here.

Both Compose profiles use a nonroot runtime, dropped Linux capabilities, no-new-privileges, restart policy and readiness healthcheck. Docker execution has not been verified in the development runner; test the image in the actual hosting environment before launch.

## Environment contract

| Variable | Default | Meaning |
| --- | --- | --- |
| `ATLAS_DEPLOYMENT` | local | local or public |
| `ATLAS_DB_PATH` | unset | local durable SQLite file; prohibited in public mode |
| `ATLAS_LOCAL_PORT` | PORT or 3000 | exact allowed local workspace port |
| `PORT` | Next default 3000 | server port; keep aligned with local policy |

## Health and readiness

| Route | Healthy body | Failure |
| --- | --- | --- |
| GET /api/health | `{"status":"ok"}` | Liveness is independent of DB |
| GET /api/ready | `{"status":"ready","mode":"local","storage":"enabled"}` (or public/disabled) | 503 `{"status":"unready"}` for configuration/DB failure |

Both use no-store. Readiness validates runtime config and, if enabled, checks the SQLite schema with a read query. It does not test write throughput, disk space or external certificates. Liveness deliberately remains available if readiness fails. Docker healthchecks use readiness.

## API traffic and diagnostics

Workspace endpoints use a process-local 60-second fixed window: 240 total operations, 60 requests without a valid session token, 60 per session, 20 mutations per session. A bounded 2,048-key map expires stale entries; it does not trust client-supplied forwarded IP headers. Rate limit responses have HTTP 429 and Retry-After. Input body is capped at 512 KiB, requires application/json, and has a 5-second streaming deadline (408). These are local abuse controls, not distributed DDoS protection.

Responses include a generated X-Request-ID. Accepted/rejected mutation outcomes (apart from disabled storage, origin rejection and throttling) and unexpected failures emit JSON lines to stdout/stderr: timestamp, controlled operation, status, request ID and duration. No cookies, payloads, raw IPs, file paths, SQL, sources or owner identifiers are logged. Keep logs access-controlled and rotate/retain them according to operational needs.

## Data backup and recovery

1. Stop the local service cleanly. Do not delete its named volume.
2. Copy the complete database directory (including SQLite journal/WAL companion files if present) to a restricted backup location. Preserve file permissions. For live backups, use a tested SQLite backup mechanism rather than copying a live file.
3. Restore to a new directory on a test machine, set ATLAS_DB_PATH, and check readiness. Verify saved records using the original browser cookie before relying on the backup. Losing that cookie loses access, even if the database is restored.
4. For an application rollback, confirm schema compatibility before starting the previous image; keep the original backup and do not run destructive migration scripts. Version 1 storage schema is unchanged in Phase 14.

If a workspace write is interrupted, refresh the list before retrying. If readiness fails, inspect configuration and local database permissions without publishing the data. The public demo can still operate in memory; it must not read local workspace records.

## Verification and release checklist

- `npm run check`: lint, types, unit/integration, production build, gzip budget.
- `npm run audit:production`: current registry advisory scan; CI fails on high/critical runtime dependency advisories.
- `npm run smoke:deployment`: starts actual production servers for public/disabled, invalid public persistence and local persistence; verifies readiness, guards and no database creation on invalid public config.
- `npm run test:e2e`: desktop/mobile, CSP compatibility (globe, worker, asset downloads), health/readiness, workspace restoration and automated accessibility.
- Before going live: review deployment logs, proxy TLS/HSTS, production rate limits, Docker build/healthcheck, real device accessibility and performance, and dependency audit again. Do not enable public persistence until real authentication and authorization are designed and tested.
