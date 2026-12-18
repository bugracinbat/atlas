# ADR 0013 — Local-first durable workspace repository

- Status: accepted
- Context: Phase 12 requires restoring committed workspace state, but the local environment lacks PostgreSQL/PostGIS and no hosted database has been configured.

## Decision

Use a versioned canonical snapshot contract, an explicit repository interface, a Node SQLite implementation with transactional migrations and optimistic revision checks, and typed same-origin route handlers. Make the server opt-in via ATLAS_DB_PATH. Scope anonymous local records by a cryptographically random HttpOnly browser-session cookie (hashed server-side). Store inputs and provenance; reconstruct derived results. Do not save transient drafts or implicitly persist edits.

## Consequences

Local runs can demonstrate real full-stack persistence and deterministic replay with no new runtime package or paid service. SQLite and anonymous cookie isolation are not production multi-tenant or spatial database solutions; PostgreSQL/PostGIS, account authentication, operational safeguards and deployment are future work. The repository interface permits a later storage adapter without changing the client contract.
