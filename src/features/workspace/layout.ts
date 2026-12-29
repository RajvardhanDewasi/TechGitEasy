import type { Point } from "@/analysis/graph/scene";
import { Graph, layout } from "@dagrejs/dagre";

// Keep disconnected islands out of the main rank. Partition in O(V+E), lay out each
// independently, then pack bounding boxes in rows. Ordering is stable within a view.
export function arrange(
  ids: string[],
  edges: { from: string; to: string }[],
  horizontal: boolean,
  labels = false,
  routes?: Record<string, Point[]>,
) {
  const adjacent = new Map(ids.map((id) => [id, [] as string[]]));
  const outgoing = new Map(ids.map((id) => [id, [] as string[]]));
  for (const e of edges) {
    outgoing.get(e.from)!.push(e.to);
    adjacent.get(e.from)!.push(e.to);
    adjacent.get(e.to)!.push(e.from);
  }
  const seen = new Set<string>();
  const islands: string[][] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    const part = [id];
    seen.add(id);
    for (const key of part)
      for (const neighbor of adjacent.get(key)!) {
        if (seen.has(neighbor)) continue;
        seen.add(neighbor);
        part.push(neighbor);
      }
    islands.push(part);
  }
  const positions: Record<string, { x: number; y: number }> = {};
  // Balance large sets of isolated files instead of producing a very tall strip.
  const rowWidth = Math.max(horizontal ? 1300 : 1040, Math.sqrt(ids.length * 300 * 110 * 1.6));
  let x = 0,
    y = 0,
    height = 0;
  for (const part of islands.sort((a, b) => b.length - a.length)) {
    if (part.length === 1) {
      if (x && x + 236 > rowWidth) {
        x = 0;
        y += height + 56;
        height = 0;
      }
      positions[part[0]!] = { x, y };
      x += labels ? 302 : 268;
      height = Math.max(height, 64);
      continue;
    }
    const g = new Graph()
      .setGraph({
        rankdir: horizontal ? "LR" : "TB",
        ranksep: labels ? (horizontal ? 158 : 72) : horizontal ? 115 : 50,
        nodesep: labels ? 46 : 32,
        edgesep: 32,
      })
      .setDefaultEdgeLabel(() => ({}));
    for (const id of part) g.setNode(id, { width: 236, height: 64 });
    for (const id of part) for (const next of outgoing.get(id)!) g.setEdge(id, next);
    layout(g);
    const width = Math.max(...part.map((id) => g.node(id).x + 118));
    if (x && x + width > rowWidth) {
      x = 0;
      y += height + 56;
      height = 0;
    }
    for (const key of part) {
      const p = g.node(key);
      positions[key] = { x: x + p.x - 118, y: y + p.y - 32 };
      height = Math.max(height, p.y + 32);
    }
    if (routes)
      for (const edge of g.edges()) {
        const points = g.edge(edge).points;
        // Retain Dagre's intermediate bends for edges spanning multiple ranks.
        if (points.length > 3)
          routes[edge.v + "-" + edge.w] = points
            .slice(1, -1)
            .map((p: Point) => ({ x: p.x + x, y: p.y + y }));
      }
    x += width + (labels ? 72 : 32);
  }
  return positions;
}
