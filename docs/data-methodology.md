# Data sources and model methodology

## Geographic data
- Source: [Natural Earth](https://www.naturalearthdata.com/) vector country data, redistributed by [world-atlas 2.0.2](https://github.com/topojson/world-atlas).
- Dataset: countries-110m.json for the 2D fallback and countries-50m.json for the WebGL globe, bundled by npm and generalized at 1:110m / 1:50m respectively.
- License: Natural Earth data is public domain; refer to its [terms of use](https://www.naturalearthdata.com/about/terms-of-use/).
- Boundaries are simplified, not a legal determination of territory. The globe texture is locally generated from country and land shapes with decorative shading and graticule; it is not satellite imagery, measured elevation or a live base map.
- Hub coordinates in the domain module are approximate reference city locations for the illustrative scenario. They have not been independently validated as asset coordinates.

## Scenario data status
Every connection is a hypothetical link between reference hubs. A city-to-city great-circle line on the sphere is not a real rail alignment, pipeline route or navigational course. There is no evidence that the depicted routes exist, have permits or are economically viable. Geographic infrastructure records should later carry explicit provenance, geometry precision, source date, and status.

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
