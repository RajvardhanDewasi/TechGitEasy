# Phase 7 input contract

Phase 6 supplies an evidence list and query engine for imports. Phase 7 now consumes this contract. See [source navigation](CODE_EXPLORER_HANDOFF.md).

1. Obtain `result.graph` from [useAnalysis](../src/features/workspace/use-analysis.ts) after the scoped snapshot is loaded. A missing or outdated graph needs **Reanalyze repository**. Respect partial and syntax-only status. Keep PaperTrade and cloud-only entries separate.
2. [Graph, Vertex, Edge, Evidence, Relation and Layer](../src/analysis/graph/build.ts) are serialized data. Identity includes scope outside the graph and repo, snapshot, manifest, mode, semantic engine, graph version and completion time inside it. Never combine snapshots. Vertex key is the semantic declaration ID or a prefixed file, API or model key. Numeric node and edge IDs are array positions valid only in this graph.
3. Use [service](../src/analysis/graph/service.ts) in a worker for projections. `lookup(key)` returns a numeric node or undefined. Zero is valid. `neighborhoodView(id, depth)` returns the union of upstream and downstream nodes within depth and their induced filtered edges. Positions remain original IDs. `statistics` always describes the full graph. For interactive searches reuse [the existing worker](../src/workers/dependency.worker.ts). Send init with topology once, then query with increasing id, node, direction, depth and optional layer and type. Ignore superseded replies. Terminate on unmount or graph change.
4. Use `components()` on the desired projection for group membership, condensed adjacency and source-first component order. The raw graph may contain cycles. Stored cycles.modules uses runtime imports. cycles.calls uses resolved invocations. Ranking is file PageRank. Neither importance nor reachability predicts breakage.
5. Preserve every edge's sites. Open a site via the [existing navigation callback](../src/features/workspace/semantic.tsx). Use its original span, including one-based columns and half-open UTF-16 offsets. Database vertex location is its first written use. Type, structure and inferred edges require distinct labels. A match on route text or a model candidate gives no runtime guarantee.
6. Apply the 300-node initial display cap after querying, indicate hidden results and retain the full graph for later requests. Preserve keyboard access, focus, reduced motion and [the list alternative](../src/features/workspace/graph-explorer.tsx). Never put source identifiers in URLs or remote requests.

~~~ts
import { service } from "@/analysis/graph/service";
import type { Graph } from "@/analysis/graph/build";

export function nearbyModules(graph: Graph, fileId: string) {
  const api = service(graph, { layer: "runtime", type: "IMPORTS" });
  const id = api.lookup("file:" + fileId);
  return id === undefined ? undefined : api.neighborhoodView(id, 1);
}
~~~

For a shortest path, `shortest(source, destination, direction, maxDepth)` returns edge indices in traversal order. Null means unreachable within the filter and bound. An empty array means the same node. Reverse traversal preserves the original edge orientation. Check the [graph tests](../tests/unit/graph.test.ts) before changing IDs, direction or evidence rules.
