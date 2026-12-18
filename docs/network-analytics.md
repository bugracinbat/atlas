# Network analytics · Phase 11

Version: `atlas-network/1.0.0`. The analytical graph is a schematic mathematical model, not a shipping/rail routing, physical network, capacity or infrastructure risk assessment. It uses the same filtered line geometry already present in the workspace.

## Graph contract

- Build an undirected weighted multigraph over exact authored longitude/latitude pairs. Each nonzero consecutive segment is an edge with a stable asset ID and vertex index, an asset provenance status, and spherical length in km using the existing Earth radius.
- Exact matching vertices join, including intermediate vertices. No snapping, geometric crossing detection, spatial tolerance, surveyed alignment, direction, commodity compatibility, capacity, or transfer infrastructure is inferred. A point-only marker does not create an isolated graph vertex; a visible reference point at the exact coordinate supplies a readable label.
- Parallel edges remain separate; degree counts distinct neighbors. Zero-length consecutive segments are skipped, and graph identity and sorting are deterministic.
- Scope selects rail + maritime (a fictional assumption of transfer at identical vertices), rail, maritime, or energy geometry. Energy scope does not imply oil/gas interoperability. The default evidence filter is hypothetical only. Mixed mode includes curated documented schematics while retaining documented source status. Unverified imports and draft geometries are excluded; explicitly hypothetical imports are included in catalog mode if otherwise eligible.
- Existing map filters, temporal eligibility and category selections precede graph building. A planning-stage fictional line may enter the graph when visible; visibility is not proof of operation. Dated evidence mode contains no hypothetical geometry. No real-time data is requested.

## Algorithms

| Metric | Definition / algorithm |
| --- | --- |
| Connected groups | Iterative DFS over adjacency; each isolated retained vertex counts as one group |
| Largest group | Maximum vertices in any group |
| Reachable pairs | Sum of `n(n-1)/2` for every connected group |
| Independent cycles | Multigraph cycle rank `E − V + C`, including parallel-edge cycles |
| Degree centrality | Distinct neighbors divided by `V−1`, zero when fewer than two vertices |
| Structural bridges | Count of graph segments whose removal increases components; iterative low-link DFS skips the parent edge, not the parent vertex, preserving parallel-edge semantics |
| Shortest path | Dijkstra with a binary min-heap and nonnegative spherical lengths; predecessor edge identity retained for each step |

Adjacency building and traversal are linear in vertices and edges before deterministic sorting. Degree uses distinct neighbor sets; sorting is O(V log V). Heap Dijkstra is O((V+E) log E) with lazy updates; low-link DFS is iterative so long imported chains do not use the JavaScript call stack. Exact equal path costs use deterministic discovery order. No negative weights, travel time, actual operating flow, or inferred geographic intersections.

## Connectivity experiment

Select one hypothetical corridor to omit all of its segments from the **analytical** graph. The original baseline node population remains, including newly isolated vertices; source geometry, timeline, scenario assumptions and the map's existing evidence layers are unchanged. The top metric cards and degree table describe the baseline graph; the comparison table shows baseline and experiment side by side. Compare connected groups, reachable pairs, isolated vertices and largest group, plus shortest path distance or disconnection. The path result describes the experiment whenever an omission is selected. Only hypothetical assets can be omitted; this is a reversible mathematical experiment, not a real infrastructure disruption analysis.

If a selection is absent after applying filters, valid endpoints are derived from the current graph; a requested omission is effective only when its hypothetical segments exist. If the original inputs become eligible again, their selection is restored. An identical origin/destination returns zero-length path; an unreachable or absent endpoint returns no path.

## Map rendering

The user can toggle the cyan analytical overlay. It draws only traversed graph segments, not whole source corridors, and synchronizes across Three.js and Canvas. The overlay is a dedicated non-pickable geometry group, with geometry disposal on change/unmount and independent canvas segment count. It does not alter normal asset coloring, picking, or visible asset counts. Filter changes recalculate the path; no stale segments remain visible when the path disconnects.

## Reproducible demonstration

Default hypothetical rail and maritime graph from the four visible illustrative transport lines:

- 9 vertices, 8 edges, 1 connected component, 0 independent cycles, 8 structural bridges.
- Baku has 3 distinct neighbors, or 37.5% normalized degree.
- Istanbul → Tashkent uses 7 weighted edges through exact schematic vertices.
- Omitting fictional atlas-route-2 retains 9 vertices but yields two components and reduces reachable unordered vertex pairs from 36 to 18; the selected illustrative path disconnects.
- All numbers are geometric graph properties, not real service availability, strategic importance, or throughput.

## Quality

Unit fixtures cover exact versus crossing coordinates, shared intermediate vertices, parallel edges, shortest paths, omission isolation, scope, trust boundaries, zero/empty paths and temporal eligibility. Browser tests verify paths, analytical overlays and unchanged asset counts in both renderers, evidence restrictions, timeline recomputation and degree inspection. Phase 12 will add persistence/backend storage without changing these semantics.

## Execution policy

Large visible catalogs are analyzed in the browser worker; current scope, evidence, endpoints and omission form one cancellable request. Superseded paths are hidden. Smaller catalogs and fallback use the identical pure contract. Vertex degree rows are paginated (50 per page); no graph vertices are dropped. See [performance methodology](performance.md).
