# Country intelligence · v0.4.0

## Coverage and sources

The first provider contains nine corridor-region countries: Armenia, Azerbaijan, Georgia, Kazakhstan, Kyrgyzstan, Tajikistan, Türkiye, Turkmenistan and Uzbekistan. The rest of the generalized map is selectable when it has a numeric identifier, but no economic data is claimed for it. This is a deliberately scoped, manually transcribed offline snapshot, retrieved on 2026-12-17, not a live World Bank API integration.

| Metric | Observation year | Source and precision |
| --- | --- | --- |
| Nominal GDP | 2025 | [WDI NY.GDP.MKTP.CD, regional table](https://data.worldbank.org/indicator/NY.GDP.MKTP.CD?locations=7E), published in millions of current US dollars with two decimals |
| Total population | 2025 | [WDI SP.POP.TOTL, regional table](https://data.worldbank.org/indicator/SP.POP.TOTL?locations=7E), people |
| Surface area | 2024 | [WDI AG.SRF.TOTL.K2, IFC regional table](https://data.worldbank.org/indicator/AG.SRF.TOTL.K2?locations=C5), square kilometres including inland water |
| Derived GDP per capita | 2025 | Nominal GDP in US dollars divided by the same-year population; not a separately retrieved WDI GDP-per-capita observation |

World Bank World Development Indicators, CC BY 4.0; the original underlying sources include national statistical agencies, OECD, UN Population Division and FAO. See each linked indicator for metadata and [World Bank dataset terms](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets). Data may later be revised; retain the observation year and retrieval date for each refresh. The source tables identify Türkiye as Turkiye and Kyrgyzstan as Kyrgyz Republic; the app uses common display names and explicit numeric geometry identifiers.

## Model and rendering

- The provider interface supplies a versionable snapshot identity, retrieval date, list and lookup; the pure metric functions preserve nulls, derive per-capita GDP, format units and calculate two-country relative bars.
- Natural Earth 1:110m numeric identifiers (strings, including leading zeroes) join the provider to geometry. All selectable shapes use the same resolution for hit testing. The underlying WebGL cartography remains 1:50m, so simplified borders can differ at fine scales.
- Select **Countries** in the layer panel or choose a country from the intelligence panel. Country mode interprets clicks on the visible globe surface or projected map as country picks, not infrastructure picks. Use **Assets** to switch back to infrastructure. The country dropdown is the equivalent keyboard-operable selection.
- Four thematic overlays use fixed threshold bins (not quantiles). The legend shows ranges and missing-data color; neutral base geography means no bundled observation. A separate outline denotes current selection, not a different value; selecting a country with missing observations does not add a thematic fill. Overlay and selection are shared across both renderers.
- Compare two countries using a common indicator and observation year. Each bar is relative to the larger available value. No global ranking, currency conversion, PPP adjustment or economic forecast is inferred.
- A scenario year is an independent hypothetical label and cannot rewrite observations.

## Updating the snapshot

1. Open the indicator pages; record each value, exact units, observation year and retrieval date.
2. Verify the numeric map IDs against the shipped topology. Do not join by loosely normalized names or fabricate values for missing observations.
3. Update provider data and metadata together. When new years differ by country, extend the observation contract and prevent incompatible-year comparisons.
4. Run unit and browser checks. Document revisions in the changelog; preserve the source citation and attribution.

Historical time series, global metric coverage, server ingestion and automatic refresh are future work. No paid data service, account, keys, API calls, or external data request occurs at application runtime.
