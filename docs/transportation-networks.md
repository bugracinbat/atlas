# Transportation networks · Phase 6

ATLAS includes seven curated transport references representing broad rail corridors, Caspian ferry connections and regional port hubs. The snapshot is dated **2026-12-17** and stored in `src/domain/transport.ts`. It is not a global freight inventory, real-time schedule, navigation dataset, or operational routing graph.

## From workspace to evidence

1. Open Transportation networks below the map; choose **Show documented transport**.
2. Filter the catalog by transport mode and reported lifecycle. This does not change energy filters, hypothetical links or imported features.
3. Select a feature to enable its corresponding category and inspect the reported date, mode, corridor, capacity (when published) and linked source. The category and global evidence filters remain authoritative. An excluded selection is explicitly marked hidden.
4. Change between Region and Globe. They share the same filtered assets and selection.
5. The generic Asset Catalog links to the evidence detail instead of displaying apparent precise coordinates or computed route length for these schematics.

The curated transport overlay starts disabled so the original scenario remains legible. Green solid links mean documented operating connections as of the source date. Dashed blue denotes a documented project without established operation in the snapshot, including one reported under construction. Amber remains hypothetical and violet remains unverified. Regional ports are not individual terminals.

## Snapshot register

| Feature | Evidence date / lifecycle | Capacity | Source |
| --- | --- | --- | --- |
| Baku–Tbilisi–Kars railway | Modernization completed May 2024 / operating | 5 million tonnes/year, reported post-modernization freight capacity | [Kazakhstan Ministry of Transport](https://www.gov.kz/memleket/entities/transport/press/news/details/1233114?lang=ru) |
| China–Kazakhstan rail corridor | 2023 / operating | Not included | [World Bank Middle Trade and Transport Corridor](https://thedocs.worldbank.org/en/doc/6248f697aed4be0f770d319dcaa4ca52-0080062023/original/Middle-Trade-and-Transport-Corridor-World-Bank-FINAL.pdf) |
| China–Kyrgyzstan–Uzbekistan railway | 2026-12-15 / construction reported | Not included | [Kyrgyz National Investment Agency](https://invest.gov.kg/en/news/21233) |
| Alat–Kuryk ferry | 2026-04-28 / documented service | Not included | [ASCO](https://asco.az/en/pages/7/28/news/2418) |
| Alat–Turkmenbashi ferry | 2026-04-28 / documented service | Not included | [ASCO](https://asco.az/en/pages/7/28/news/2418) |
| Baku / Alat port region | 2023 / operating | Not included | [World Bank Middle Corridor report](https://thedocs.worldbank.org/en/doc/6248f697aed4be0f770d319dcaa4ca52-0080062023/original/Middle-Trade-and-Transport-Corridor-World-Bank-FINAL.pdf) |
| Aktau port region | 2023 / operating | Not included | [World Bank Middle Corridor report](https://thedocs.worldbank.org/en/doc/6248f697aed4be0f770d319dcaa4ca52-0080062023/original/Middle-Trade-and-Transport-Corridor-World-Bank-FINAL.pdf) |

The World Bank's 2023 executive summary documents the rail–maritime topology, including Chinese entry points and transfer ports. Alternative Chinese crossings are grouped into one schematic. ASCO describes ferry routes but does not establish route-level capacity or future schedules. BTK's published capacity is an engineering/operating capability figure rather than observed freight throughput. All links were accessed on the snapshot date; no claims of current service availability follow from them.

## Modeling and trust boundaries

- `TransportFacts` carries mode, reported lifecycle, evidence date, retrieval date, regional corridor, country labels, geometry confidence, optional capacity and limitations. `TransportAsset` extends the shared asset model with curated source attribution.
- `matchesTransport` is a pure predicate. Visibility is the intersection of layer switches, global evidence filter, energy predicate and transport predicate. The transport predicate leaves other domains unchanged.
- Geometry is manually authored rounded regional points and lines; it is deliberately not a surveyed railway alignment, port berth, facility, sailing lane, routing result or travel distance.
- Capacity is an optional attributed measure, not a throughput estimate. Missing values remain missing; no capacity aggregation, unit conversion or vessel-to-route inference is performed.
- Imports cannot acquire curated metadata or trusted lifecycle status. No external endpoint is called by the application at runtime. The sources are fixed links for independent inspection.
- Scenario sliders continue to use only user-selected illustrative inputs. No source values are automatically fed into the model.

## Verification

Unit tests cover IDs, mode and lifecycle semantics, evidence styling, source metadata, missing capacity, filter isolation and rejection of spoofed curated import metadata. Desktop and mobile browser tests exercise select-to-enable behavior, source inspection, intersection filtering, empty results and Globe/Region synchronization. Baseline axe checks cover the workspace.

When refreshing the snapshot, verify original sources, keep the publication/evidence date separate from retrieval, retain capacity basis and unit, and treat contradictory or missing evidence as unresolved rather than guessing.
