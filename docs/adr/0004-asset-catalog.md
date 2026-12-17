# ADR 0004: Shared asset catalog and explicit import trust boundary

- Status: accepted
- Context: Previous renderers directly consumed fixed reference hubs and route IDs. Dynamic infrastructure requires renderer-agnostic geometry, metadata, visibility and provenance.
- Decision: Use a typed immutable Point/LineString catalog for built-in references and local GeoJSON features. Validate and bound the entire import before atomically replacing the local dataset. Separate declared lifecycle from effective evidence status. The workspace derives visible assets once and feeds both renderers. WebGL keys objects by ID and disposes removed line geometries.
- Alternatives: Render raw GeoJSON directly (does not validate metadata, trust or resource bounds); add a server/database now (premature before real sourced datasets and persistence requirements); let user-provided status imply verified infrastructure (unacceptable provenance ambiguity).
- Consequences: Supported geometry and metadata are intentionally narrow, local imports do not persist, and computations are approximate spherical distances. The catalog provides a stable contract for later spatial storage, sourced data ingestion and more geometry types.
