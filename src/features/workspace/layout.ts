import { Graph, layout } from "@dagrejs/dagre";

// Keep disconnected islands out of the main rank. Partition in O(V+E), lay out each
// independently, then pack bounding boxes in rows. Ordering is stable within a view.
export function arrange(
  ids: string[],
  edges: { from: string; to: string }[],
  horizontal: boolean,
  labels = false,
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
  let x = 0,
    y = 0,
    height = 0;
  for (const part of islands.sort((a, b) => b.length - a.length)) {
    const g = new Graph()
      .setGraph({
        rankdir: horizontal ? "LR" : "TB",
        ranksep: labels ? (horizontal ? 174 : 94) : horizontal ? 115 : 56,
        nodesep: labels ? 48 : 32,
      })
      .setDefaultEdgeLabel(() => ({}));
    for (const id of part) g.setNode(id, { width: 236, height: 64 });
    for (const id of part) for (const next of outgoing.get(id)!) g.setEdge(id, next);
    layout(g);
    const width = Math.max(...part.map((id) => g.node(id).x + 118));
    if (x && x + width > (horizontal ? 1300 : 1040)) {
      x = 0;
      y += height + 56;
      height = 0;
    }
    for (const key of part) {
      const p = g.node(key);
      positions[key] = { x: x + p.x - 118, y: y + p.y - 32 };
      height = Math.max(height, p.y + 32);
    }
    x += width + (labels ? 72 : 32);
  }
  return positions;
}
