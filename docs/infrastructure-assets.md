# Infrastructure asset contract (Phase 3)

ATLAS represents a network as a typed catalog of point and line geometries. The catalog is the interface between ingestion, filters, inspection and both renderers. It is not a verified infrastructure database.

## Import format

Use a UTF-8 GeoJSON FeatureCollection. This deliberately supports only two-dimensional WGS84 longitude/latitude positions, Point and LineString geometries, under a strict metadata contract. See [RFC 7946](https://www.rfc-editor.org/rfc/rfc7946). Polygon, MultiLineString, GeometryCollection, altitude and custom CRS fields are not supported.

```json
{
  "type": "FeatureCollection",
  "features": [{
    "type": "Feature",
    "id": "example-1",
    "geometry": {"type": "LineString", "coordinates": [[49.87, 40.41], [52.97, 39.99]]},
    "properties": {
      "name": "Illustrative connector",
      "category": "maritime",
      "status": "hypothetical",
      "source": "Fictional scenario — not a surveyed connection"
    }
  }]
}
```

A complete [fictional sample](../public/example-infrastructure.geojson) is downloadable in the app.

| Field | Type | Rule |
| --- | --- | --- |
| feature id | optional string or safe integer | Unique within collection; generated ordinal if absent; internally prefixed with import- |
| geometry | Point / LineString | Exactly 2 finite numeric coordinates per position, longitude ±180, latitude ±90 |
| name | required plain text | 1–100 characters |
| category | enum | energy, rail, maritime, ports |
| status | optional enum | existing, proposed, hypothetical, unverified; default unverified |
| country | optional plain text | maximum 100 characters |
| source | optional plain text | maximum 200 characters, explicit missing-source label otherwise |
| sourceUrl | optional URL | HTTP(S), absolute, no credentials, maximum 500 characters |

Unknown properties are ignored. IDs must be unique after normalization; geometry must contain distinct positions in a line. Limits: 256 KiB input, 1–100 features, 2,000 positions total. Each line requires at least two positions. A malformed or oversized collection fails atomically without replacing the previous dataset. The active dataset is ephemeral; a successful import replaces the previous imported collection and keeps built-in features. Clear removes imported assets. No file is uploaded or external source requested.

## Trust boundary

| Evidence status | Meaning | Visual treatment |
| --- | --- | --- |
| Reference point | Approximate geographic city reference, not an infrastructure verification | Cyan |
| Documented | Curated source-dated energy records, schematic geometry | Green solid operational, blue dashed planned |
| Hypothetical | Built-in fictional line or explicitly hypothetical import | Amber dashed line/point |
| Unverified | User-supplied data, including claims of existing or proposed lifecycle | Violet dashed line/point |

Imported statuses and source metadata remain declared claims. A URL is not evidence of independent verification. The inspector exposes the declared lifecycle and source alongside the effective evidence status. Phase 5 introduces curated document-backed energy metadata; no import can mark itself documented or create trusted energy facts. See [energy networks](energy-networks.md).

## Spatial calculations
Use the spherical great-circle distance with a mean Earth radius of 6371.0088 km. Sum adjacent vertices to estimate line length. The inspector midpoint is the point halfway along the summed spherical path. Neither metric is surveyed route length, travel time, feasibility or ellipsoidal precision. WebGL samples each arc into bounded angular intervals to avoid chords through Earth; Canvas uses D3 projection and clipping. Both honor the same visibility filters and evidence palette.

## Experience and testing
Search matches names, country, category, evidence label and source text. Layer switches and evidence filters derive the visible asset collection. The full catalog remains searchable, including hidden items, with a clear hidden notice. Selecting a visible asset focuses the globe; selected feature metadata remains available if filters hide it. The 2D map recenters on selected assets and supports point/line selection. Keyboard-accessible catalog controls provide non-pointer alternatives. Unit tests cover coordinate validation, lifecycle trust, URL safety, atomic parse limits and antimeridian length; E2E covers import, filters, renderer parity, failure preservation and clearing.


Phase 6 extends curated assets with optional transportation metadata. See [transportation networks](transportation-networks.md); imports cannot populate this trusted contract.

Saved corridor records adapt to the shared asset model with hypothetical status and session-only scenario provenance. Draft preview assets are renderer-only; imported features cannot acquire scenario identity.
