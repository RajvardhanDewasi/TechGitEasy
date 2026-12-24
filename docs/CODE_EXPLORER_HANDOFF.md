# Phase 8 input contract

Use the existing [imported workspace](../src/features/workspace/inspect.tsx), [local map](../src/features/workspace/imported-map.tsx) and [Monaco viewer](../src/features/workspace/monaco.tsx). PaperTrade has its own navigation and data. Phase 7 ends at selection, source jumps and returning to a map.

| Interface | Use |
|---|---|
| [Result and Span](../src/analysis/semantic/model.ts) | Check repository, snapshot, manifest, analysis completion and engine version before using references. Read original code from the active Project. Display line and column are one-based. Offsets and end positions are exclusive at the end, in UTF-16 units. |
| [Graph](../src/analysis/graph/build.ts) | Vertex.at opens the declaration or first supporting location. An edge's sites array contains the actual relationship evidence. Multiple sites can support one edge. Keep unresolved sites separate. |
| [Scene](../src/analysis/graph/scene.ts) | An n-prefixed ID maps to a graph vertex index. A d-prefixed directory is a display group. Resolve members and wire.ids against this graph only. Use the selected underlying site for navigation. A directory has no unique declaration. |
| [Navigate](../src/features/workspace/semantic.tsx) | Pass the original span and optional declaration. The symbol index maps a declaration vertex key to its semantic record. An edge click should preserve the site even when the callee is in another file. |
| [Map state](../src/features/workspace/map-state.ts) | Keep selection, target, node moves, orientation, filters and viewport scoped to the same analysis. Reopening Architecture recreates the worker. The parent keeps current state across tool switches. |

~~~ts
import type { Graph } from "@/analysis/graph/build";
import type { Navigate } from "@/features/workspace/semantic";

export function openEvidence(g: Graph, edgeId: number, siteId: number, go: Navigate) {
  const site = g.edges[edgeId]?.sites[siteId];
  if (site) go(site.at);
}
~~~

**Local links.** The repositories page resolves an opaque random token and numeric node selector from the fragment through the active Dexie partition. Links are device-local. Missing or replaced data requires reopening the appropriate snapshot. Keep source paths, names and code out of URLs. Memory exploration has no durable link.

**Next acceptance checks.** Preserve the selected path and scroll position when adding two-way navigation. Test an aliased call at S7 and its declaration at P2–5, CRLF, non-BMP text, missing sources, stale revisions, model cleanup, keyboard use and mobile fallback. Retain [map browser checks](../tests/e2e/map.spec.ts). Do not load imported language services or execute imported code.
