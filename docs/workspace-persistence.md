# Workspace persistence · Phase 12

ATLAS now has optional local server-backed persistence. No database is required to explore the offline workspace. To enable persistence, run:

```sh
ATLAS_DB_PATH=.atlas/workspaces.sqlite npm run dev -- --hostname 127.0.0.1
# or npm run build; ATLAS_DB_PATH=.atlas/workspaces.sqlite npm run start -- --hostname 127.0.0.1
```

Node 24 is recommended (native `node:sqlite`; availability starts in Node 22.13). Alternatively, `docker compose up --build` binds only to localhost and mounts a named data volume. Docker is a provided local development configuration, not a deployed environment. Do not remove the volume if you want to retain saved workspaces.

## User workflow

1. Open **Saved workspaces**. When the server is enabled, the list is scoped to the browser's anonymous session.
2. Enter a name and select **Save new workspace**. This creates a record with revision 1.
3. Change the committed workspace and select **Update saved workspace** to update the active record using its exact revision; **Save new workspace** instead creates a separate record.
4. After a refresh, choose the saved record and select **Load workspace**. Loading explicitly replaces in-memory committed state; it does not happen automatically.
5. **Delete workspace** requires confirmation and the current revision. It deletes only the saved record; the current in-memory state remains.

The snapshot includes committed custom corridors, canonical hypothetical/unverified imports, custom lifecycle schedules, map/layer and country choices, timeline, network scope/evidence/endpoints/omission/highlight, committed throughput inputs, the last completed economic simulation input, named comparison snapshots and sensitivity range. Unsaved corridor drafts, unapplied inputs, alternative-name draft, camera orientation, playback, zoom, transient UI and generated results are not persisted. Geometry, economic results and comparison outputs are reconstructed from validated inputs. A historical last run can remain detached from a subsequently edited or deleted corridor.

## Data contract

`schemaVersion: 1` is separate from the economic model version. The canonical validator rebuilds accepted fields, reuses corridor, GeoJSON, schedule, simulation and comparison validators, rejects unsupported schema/model versions, caps import and corridor collections, rejects duplicate IDs and orphan schedules, and never upgrades import provenance. The maximum request and snapshot budget is 512 KiB. Demo schedules and bundled geographic/source data are not stored per workspace.

Database table `workspaces` has UUID ID, opaque hashed owner, bounded name, monotonic revision, UTC created/updated timestamps and canonical JSON snapshot. Migration 1 runs inside an immediate transaction and records `PRAGMA user_version=1`. Unknown newer schemas are rejected. Parameterized statements, WAL, a busy timeout and compare-and-swap revision checks prevent partial and stale mutations. Per-browser limit 20 records; global limit 200 records. The repository interface separates the storage implementation from route handlers; no SQL is generated from untrusted identifiers.

## API (same origin; Node runtime)

| Method | Route | Result |
| --- | --- | --- |
| GET | /api/workspaces | 200 list metadata; initializes session cookie if absent |
| POST | /api/workspaces | 201 create `{name,snapshot}` |
| GET | /api/workspaces/:id | 200 complete record |
| PUT | /api/workspaces/:id | 200 update `{name,snapshot,revision}` |
| DELETE | /api/workspaces/:id | 200 delete `{revision}` |

Errors return `{error:string}`, no-store. 400 invalid schema/data/revision, 401 missing session, 403 cross-origin mutation, 404 unavailable or other-session record, 409 stale revision or quota, 413 oversized body, 408 body deadline, 415 wrong content type, 429 rate limited, 503 disabled persistence, 500 internal storage fault. Mutations require same-origin Origin header, JSON content and session cookie; request bodies are byte-bounded while streaming.

## Threat model and operational limits

Phase 14 restricts workspace operations to explicit local deployment: public mode refuses a configured database path, local browser access requires the loopback host/port and same-origin fetch metadata, streaming bodies have a five-second deadline, and process-local rate limits return 429 with Retry-After. See [deployment operations](deployment.md).

The server is opt-in; do not enable persistence on an unauthenticated public host. An anonymous 256-bit cookie with HttpOnly, SameSite=Strict, HTTPS Secure when applicable, and one-year expiry scopes requests to a browser; only its SHA-256 hash is stored. This is browser-session isolation, NOT account authentication or a multi-tenant production security boundary. Cookie deletion or expiry loses access to those records; there is no account recovery, cross-device sharing, rate limiting, backup UI, or user identity. Do not store secrets or personal data. Local SQLite files and journals are gitignored; the operator is responsible for filesystem security and backups.

SQLite is the first durable adapter because it can be tested without infrastructure or dependencies. It is not PostgreSQL/PostGIS, does not provide spatial SQL, and synchronous I/O is intended for local single-process use. A future PostgreSQL adapter can implement the same repository interface using explicit transactions, JSONB and PostGIS geometry with revised migrations. Do not use the SQLite file on network filesystems or ephemeral serverless disks.

## Verification

Unit tests exercise canonical validation, model replay, SQLite migration, durable reopen, owner isolation, quotas, revision conflicts and HTTP request handling. Browser tests exercise create, reload/load, committed corridor and schedule restoration, last-run and comparison restoration, update, and confirmed deletion. Playwright enables persistence using an isolated temporary database. Phase 13 focuses on performance and reliability; production authentication and deployment remain Phase 14.
