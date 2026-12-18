# ADR 0008 — Session-scoped hypothetical corridor authoring

**Status:** Accepted for Phase 7

## Context

Interactive geographic authoring should support editing and scenario assumptions without mutating the curated evidence catalog or falsely implying a physical transport route.

## Decision

Maintain two state boundaries: an editable draft containing string input values, and validated committed corridor records. The domain validator returns a typed record only after validating text, type, bounded coordinates, distinct non-antipodal adjacent vertices, and paired optional capacity/utilization assumptions. The saved adapter always creates a hypothetical asset with a session identifier and source kind; imports cannot claim that kind.

Both renderers accept an explicit waypoint-picking mode and return geographic coordinates rather than persisting state. The workspace converts valid draft positions to temporary marker/line assets in their own namespace. They bypass catalog visibility filters for authoring and are not selectable as saved features. Saved records use normal filtering and styling. Numeric forms and reference cities are equivalent non-pointer input alternatives.

## Consequences

Cancellation does not modify committed assets; edits retain IDs, precision, and original values until Save. Curated evidence remains immutable and no runtime service is introduced. Draft previews can overlap an existing saved corridor during editing, but are temporary and explicitly reported. Persistence, route feasibility, terrain, multi-modal graph validation, actual capacity and simulation integration remain future phases.

## Alternatives

Mutating the catalog on every click would mix draft and committed state. Deriving a route from published schematics would claim connectivity the data does not establish. Persisting automatically before a storage/serialization contract is defined would add premature migration complexity.
