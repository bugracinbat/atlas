# Temporal intelligence · Phase 10

Version: `atlas-temporal/1.0.0`. ATLAS distinguishes dated evidence, unfiltered browsing and fictional schedules. It is not a live or historical infrastructure inventory; in particular, absence in a year is not evidence that a connection did not exist.

## Views

| Mode | Years | Behavior |
| --- | --- | --- |
| All assets | 2000–2040 | Existing catalog, layer filters and unverified imports are unchanged. Year labels the illustrative model only. |
| Dated evidence | 2000–2026 | Include the curated source observation at or after its explicitly assigned observation year, plus timeless schematic geographic reference points. Exclude hypothetical and imported assets. |
| Hypothetical future | 2026–2040 | Freeze the 2026 curated snapshot (including reported projects), preserve reference points, and show hypothetical assets from their fictional planning year onward. Exclude undated/imported assets. |

The evidence filter operates at annual granularity; a record dated December 2026 is eligible for year 2026, not earlier. This is a cumulative collection of available dated observations, not a reconstructed network as of December 31, a complete set of historical operations, or a claim that status stayed constant after publication. No current data request or historical inference is performed. A boundary is present-day generalized Natural Earth geography, not a historical border.

The timeline only narrows the assets eligible for the map. Category toggles, evidence status, energy commodity/lifecycle and transport mode/lifecycle filters still apply. The catalog and explorers continue to list all assets and distinguish visible/hidden status. Draft waypoint geometry stays visible independently for editing. The timeline record list distinguishes Time filtered from Layer hidden. Selection can inspect a hidden record without making it visible. Both WebGL and Canvas receive the same visible asset list.

## Dated observation ledger

The ledger is a manually enumerated identifier-to-year mapping tied to existing source-documented records, using their reporting or explicitly dated modernization observation. The original source label, URL, status date, geometry disclaimer and capacity basis stay intact in the source inspectors. Dates are not derived by parsing free-form strings and do not indicate commissioning.

| Catalog record | Observation year | Basis |
| --- | ---: | --- |
| SCP | 2026 | bp first-half results |
| TANAP | 2023 | TANAP information note |
| TAP | 2026 | Operator six-year operations report |
| BTC | 2026 | bp first-half results |
| Central Asia–China A–C; Line D | 2025 | EIA regional brief |
| Ceyhan region | 2026 | bp first-half results |
| BTK | 2024 | Reported modernization completion, May 2024 |
| China–Kazakhstan rail; Baku/Alat and Aktau port regions | 2023 | World Bank Middle Trade and Transport Corridor report |
| CKU project | 2026 | National Investment Agency report |
| Alat–Kuryk; Alat–Turkmenbashi ferries | 2026 | ASCO operator reporting |

See [energy sources](energy-networks.md) and [transport sources](transportation-networks.md) for original source references. A capacity source year may differ from a lifecycle observation year; no capacity interpolation is performed. World Bank indicators retain their own dated snapshot and do not follow the slider.

## Hypothetical lifecycles

A fictional schedule contains three distinct whole years satisfying `2026 ≤ planned < construction < operation ≤ 2040`. The stage is inclusive at each boundary, and the asset is hidden before planning. Every stage retains the original hypothetical evidence status and dashed map encoding. No existing or proposed documented feature is relabeled as operational by the timeline.

The five bundled scenario geometries use these **invented** dates only to demonstrate the interaction:

| ID | Planning | Construction | Operation |
| --- | ---: | ---: | ---: |
| atlas-route-1 | 2026 | 2028 | 2032 |
| atlas-route-2 | 2027 | 2030 | 2034 |
| atlas-route-3 | 2028 | 2031 | 2036 |
| atlas-route-4 | 2029 | 2032 | 2037 |
| atlas-route-5 | 2030 | 2034 | 2039 |

Saved custom corridors can be scheduled in the timeline's expandable records/editor. Enter the three years, save explicitly, and choose Hypothetical future. Invalid input leaves the prior schedule untouched. Removing a schedule hides the corridor in the temporal views; deleting the corridor removes its schedule. Imports cannot author schedules or supply trusted dates. Schedules are local to the session, with no backend/export yet.

## Controls and quality

The slider, previous/next buttons, snapshot shortcut and start/pause playback provide equivalent manual control. Playback is opt-in, advances one year each second and stops at the selected mode's maximum. Switching mode or manually setting a year pauses it; no animation is required for interpreting the data.

Unit tests cover the ledger's exact IDs, annual bounds, status preservation, provenance isolation, schedule boundaries, validation and eligible record order. Browser tests cover both map projections, playback, custom schedules, source status and model year label. The baseline accessibility scan includes the timeline. The table scrolls independently on narrow screens.

Economic simulation and comparison retain their explicit horizons and inputs, independent of the calendar year. Phase 11 will add network analytics, without treating schematic geography as measured capacity or routing.
