# Energy networks · v0.5.0

## Coverage and evidence

ATLAS includes seven source-documented energy features: six pipeline corridors and one export-region hub. This is a regional starter snapshot, not comprehensive global infrastructure coverage or a live pipeline database. Source review date: 2026-12-17.

| Feature | Reported lifecycle | Status source date | Capacity statement |
| --- | --- | --- | --- |
| South Caucasus Pipeline | Operational | [bp 2026 H1 results](https://www.bp.com/en_az/azerbaijan/home/news/business-updates/2026-first-half-results.html) | 0.9 Tcf/year post-expansion, [EIA Feb 2025 table 4](https://www.eia.gov/international/content/analysis/regions_of_interest/Caspian_Sea/pdf/Caspian%20Sea%20Regional%20Analysis%20Brief%202025.pdf) |
| TANAP | Operational | [TANAP 2023 information note](https://www.tanap.com/store/file/tanap-information-note-2023.pdf) | 16 bcm/year reported in 2023; later potential expansions excluded |
| TAP | Operational | [TAP November 2026](https://www.tap-ag.com/news/tap-stories/six-years-of-operations-tap-continues-to-evolve) | 10 bcm/year initial capacity, [2020 announcement](https://www.tap-ag.com/news/news-stories/tap-starts-commercial-operations); operator reported additional 1.2 bcm/year long-term capacity available in 2026, not summed into a current total |
| BTC | Operational | [bp 2026 H1 results](https://www.bp.com/en_az/azerbaijan/home/news/business-updates/2026-first-half-results.html) | 1.2 million bbl/day published throughput capacity, [bp History of ACG](https://www.bp.com/en_az/azerbaijan/home/who-we-are/operationsprojects/acg2/History-of-ACG.html), undated page retrieved Dec 17 2026 |
| Central Asia–China A–C | Operational | [EIA Feb 2025](https://www.eia.gov/international/content/analysis/regions_of_interest/Caspian_Sea/pdf/Caspian%20Sea%20Regional%20Analysis%20Brief%202025.pdf) | 55 bcm/year combined, [CNPC 2018 slide 7](https://www.cnpc.com.cn/en/xhtml/pdf/2018WGCNaturalGas.pdf) |
| Central Asia–China Line D | Planned | [EIA Feb 2025](https://www.eia.gov/international/content/analysis/regions_of_interest/Caspian_Sea/pdf/Caspian%20Sea%20Regional%20Analysis%20Brief%202025.pdf) | 1.1 Tcf/year planned, not commissioned or operating capacity |
| Ceyhan export region | Operational export region | [bp 2026 H1 results](https://www.bp.com/en_az/azerbaijan/home/news/business-updates/2026-first-half-results.html) | Not included; pipeline capacity is not a terminal capacity estimate |

Source facts are independently transcribed from public primary/operator or government reporting. ATLAS does not redistribute original maps or technical plans. The dated snapshot can become stale. Reported operational means documented as operational as of that source, not a claim about real-time availability. Reported planned means documented as planned as of that source, not a current construction or commissioning claim.

## Geometry and capacity semantics

- Routes are authored rounded regional schematic connections, not surveyed pipeline alignments, detailed facility maps, engineering designs or navigation data. The Ceyhan point is a city-region reference, not the coordinates of a terminal. The generic feature inspector suppresses precise-looking coordinates and computed route lengths for these features.
- Principal direction describes the broad economic corridor; it is not actual physical flow, hydraulic behavior, or a claim that reverse flows are impossible.
- Capacity preserves the source's unit and descriptive basis. Gas in bcm/year and Tcf/year, oil in million barrels/day, initial/design/planned and actual throughput are not interchangeable. No aggregation, unit conversion, utilization estimate, live telemetry, pressure model or flow simulation is included.
- Existing scenario inputs (Mt/year × utilization) are independent of energy capacity. No change to hypothetical scenario assumptions is induced by selecting a documented asset.

## Explore

1. In Energy networks select **Show energy layer** or select an energy feature. Other map layers remain unchanged.
2. Commodity and lifecycle selectors filter only energy features and share state with both map renderers. The generic map-status selector remains a separate intersecting evidence filter.
3. A documented operating corridor is green/solid; documented planned is blue/dashed; hypothetical amber/dashed; unverified violet/dotted. Reference city points remain cyan. Selected lines are white while the inspector retains the evidence and lifecycle.
4. Select a result to focus the map and inspect its reported status, capacity basis, links and dates. A hidden selection is retained and identified rather than silently altering unrelated filters.
5. Imports can declare energy lifecycle but never create a curated source or trusted energy metadata. Missing commodity and capacity remain unspecified; an imported existing claim cannot pass the documented-operational filter.

## Maintenance and roadmap

Update each source and its observation date separately. Keep capacity unit, basis and publication date, and never promote a project based solely on a hypothetical scenario. Add tests for any new asset/provider. Future phases should add broader licensed geographic datasets and qualified temporal status; graph topology and reproducible simulation will be designed separately. This phase deliberately does not model physical network flow, facility details or vulnerability analysis.
