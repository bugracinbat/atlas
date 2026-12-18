# Data sources and model methodology

## Geographic data
- Source: [Natural Earth](https://www.naturalearthdata.com/) vector country data, redistributed by [world-atlas 2.0.2](https://github.com/topojson/world-atlas).
- Dataset: countries-110m.json for the 2D fallback and countries-50m.json for the WebGL globe, bundled by npm and generalized at 1:110m / 1:50m respectively.
- License: Natural Earth data is public domain; refer to its [terms of use](https://www.naturalearthdata.com/about/terms-of-use/).
- Boundaries are simplified, not a legal determination of territory. The globe texture is locally generated from country and land shapes with decorative shading and graticule; it is not satellite imagery, measured elevation or a live base map.
- Hub coordinates in the domain module are approximate reference city locations for the illustrative scenario. They have not been independently validated as asset coordinates.

## Scenario data status
Every original illustrative connection is a hypothetical link between reference hubs. Local imported GeoJSON can declare existing or proposed assets, but such declarations are unverified, regardless of supplied source. A city-to-city great-circle line on the sphere is not a real rail alignment, pipeline route or navigational course. There is no evidence that the depicted routes exist, have permits or are economically viable. The current catalog records declared source, URL and lifecycle status; later verified datasets need explicit provenance, geometry precision, observation dates and evidence verification.

## Model: throughput preview v0
Inputs: annual capacity C in million metric tonnes per year (Mt/yr); utilization U in percent.

```text
annual throughput = C × U / 100
unused capacity   = C − annual throughput
```

Example: C = 20 Mt/yr, U = 75%; throughput = 15 Mt/yr; unused capacity = 5 Mt/yr.

Capacity must be finite and nonnegative; utilization must be finite and between 0 and 100. The UI offers a bounded illustrative capacity range of 5–40 Mt/yr. These values are not empirical measurements or projections. Scenario year is a label; it does not modify assumptions or results.

## Excluded from Phase 1
Capital and operating costs, tariff schedules, customs, real network flow, transport times, inflation, exchange rates, construction feasibility, bottleneck analysis and policy effects. No claimed forecasts, ROI estimates or actual infrastructure status.

## Requirements for future models
Document equations, units, source links, data timestamps, assumptions, version, validity bounds, sensitivities and known exclusions. Keep model estimates distinct from observed values. Future data ingestion must respect each provider's redistribution terms. Model uncertainty and verification must not be replaced with confident prose or fabricated numbers.

## Imported geometry measurements
ATLAS sums great-circle distances between supplied LineString vertices using a mean Earth radius of 6,371.0088 km. This is an approximate spherical surface length and does not measure terrain, surveyed alignment or travel distance. GeoJSON coordinate positions use longitude and latitude in WGS84; this application renders arcs instead of treating a GeoJSON line as a navigational route. See [asset contract](infrastructure-assets.md).

## Country observations
The bundled World Bank WDI snapshot includes 2025 nominal GDP and population, 2024 surface area and derived same-year GDP per capita, across nine countries only. Observation year and retrieval date are separate from the hypothetical scenario year. See [country intelligence](country-intelligence.md) for source URLs, attribution, precision and coverage.

## Energy observations
The curated snapshot contains dated public-source capacity and lifecycle observations, not live data. Geometry is a schematic and capacity units/bases cannot be combined arbitrarily. See [energy network specification](energy-networks.md) for source links, dates and limitations.

## Transportation snapshot

Rail, ferry and regional port metadata is curated from dated public operator, government and World Bank sources. Published capacity is not freight throughput; no schedules or surveyed locations are supplied. See [transportation networks](transportation-networks.md).

## User-created corridors

Waypoint geometry is a user-authored schematic. Great-circle segment length is not surveyed or navigable length. Optional capacity/utilization values are user assumptions, not observed data. See [corridor editor](corridor-builder.md).

## Economic simulation

The economic workbench uses user assumptions and a hypothetical length, not live estimates, surveyed geometry or sourced capacity. Model inputs and outputs use constant USD million, with distinct mass and gas-volume service units. See [simulation engine](simulation-engine.md).

## Comparison and sensitivity

Comparison scenarios share source identity and schematic length, compatible units and a common horizon; different discount rates are explicitly identified. Relative perturbations are bounded and do not imply probability. See [scenario comparison](scenario-comparison.md).

## Temporal evidence

Phase 10 uses an explicitly enumerated ledger of observation years from the existing curated sources, not commissioning dates or complete historical inventory. Frozen source records in a future view are not forecasts. Fictional schedule stages retain hypothetical provenance; imports never become dated evidence. See [temporal intelligence](temporal-intelligence.md).

## Schematic topology

Phase 11 uses exact authored shared vertices; no intersections, transfer services, routing, interoperable energy connections or operating capacity are inferred. The graph is undirected and weighted by spherical length. Connectivity and degree describe only visible schematic geometry, while hypothetical omission never mutates source data. See [network analytics](network-analytics.md).

## Persisted snapshots

Canonical versioned workspace snapshots preserve hypothetical and unverified provenance and completed simulation inputs; outputs are recomputed. Bundled reference data is not duplicated or upgraded by saved snapshots. See [workspace persistence](workspace-persistence.md).
