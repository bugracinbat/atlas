# Security
ATLAS Phase 3 uses local client-side state, bundled geographic data and optional user-provided GeoJSON. Imports do not leave the browser. The parser bounds input size, feature/coordinate counts and metadata, rejects unsupported geometry and unsafe source URL schemes, and replaces the dataset only after complete validation. Source links are displayed as plain text; no request is made to verify them. There are no user accounts, backend services, stored credentials, payment workflows or live external APIs. This is not a claim of production security.

Report vulnerabilities privately to the repository owner via GitHub's private vulnerability reporting if enabled. Otherwise request a private contact channel; do not disclose exploit details publicly. Keep dependencies locked, avoid committing environment files, minimize workflow permissions and validate all future data imports. Future persistence and authentication require a documented threat model before deployment.

Country indicator data is bundled; source links are fixed HTTPS attribution destinations, not runtime ingestion targets. No external provider credentials or user-location data is required. Missing observations remain explicit.

Curated energy source URLs are fixed attribution links. GeoJSON imports cannot create curated status or trusted energy metadata; unfamiliar properties are ignored. The dataset contains only broad regional schematics and dated public observations, no sensitive facility coordinates or operational telemetry.


Transportation sources are fixed public attribution links. Imports cannot forge trusted transport metadata. Geometry is broad and schematic; no schedules, operational telemetry, or facility-level precision are provided.

Corridor authoring is local session state with bounded inputs and geometry, no network requests, and no persistence. User text is rendered as text; only validated hypothetical records enter the catalog. No user-created data can acquire curated evidence status.

Simulation inputs are finite and bounded, with at most 40 annual operating rows. The pure engine makes no requests, and exported JSON is created from the last completed result locally. It contains the user-entered assumptions and source identity; no file is uploaded or persisted automatically.

Scenario comparison allows at most three alternatives and seven bounded one-at-a-time perturbations using the existing validated model. User names remain plain text. Exports are local JSON downloads; no uploads, backend persistence or remote computation.

Temporal schedules remain local, bounded and explicitly hypothetical; imported arbitrary dates never become trusted evidence. No new network requests, storage, credentials or executable imports are introduced.

Network analytics accepts only existing validated asset geometry, excludes unverified imports and drafts, and does not perform external requests. Omission is restricted to hypothetical assets and never rewrites source data; the map overlay does not participate in picking.

## Workspace API

Optional local persistence is disabled unless ATLAS_DB_PATH is set. Same-origin JSON mutations, bounded streaming body, hashed anonymous session ownership, parameterized SQL, bounded record quotas and revision checks reduce local risks. Do not enable on an unauthenticated public host. No account recovery or production identity exists. See [persistence threat model](docs/workspace-persistence.md).
