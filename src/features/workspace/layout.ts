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

import type { Item } from "@/analysis/graph/scene";
// Use Dagre's rank and crossing order, folding wide or sparse ranks onto a bounded grid.
// All channels between grid cells are clear across the whole drawing.
export function compact(
  items: Item[],
  wires: { from: string; to: string }[],
  horizontal: boolean,
  columns = 4,
) {
  const positions: Record<string, Point> = {};
  if (!items.length) return positions;
  const ids = items.map((m) => m.id);
  const skeleton = new Graph()
    .setGraph({ rankdir: "TB", ranksep: 96, nodesep: 48, ranker: "tight-tree" })
    .setDefaultEdgeLabel(() => ({}));
  for (const id of ids) skeleton.setNode(id, { width: 236, height: 64 });
  const connected = new Set<string>();
  for (const e of wires)
    if (e.from !== e.to) {
      skeleton.setEdge(e.from, e.to);
      connected.add(e.from);
      connected.add(e.to);
    }
  layout(skeleton);
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const key = item.frame ?? "";
    const row = groups.get(key) ?? [];
    row.push(item);
    groups.set(key, row);
  }
  let rank = 0;
  for (const [frame, group] of [...groups].sort(([a], [b]) => Number(!a) - Number(!b))) {
    const width = Math.min(
      horizontal ? 5 : Math.min(columns, items.length <= 12 ? 3 : 4),
      Math.max(2, Math.ceil(Math.sqrt(group.length))),
    );
    const sorted = group.sort((a, b) => {
      const p = skeleton.node(a.id),
        q = skeleton.node(b.id);
      return (
        Number(connected.has(b.id)) - Number(connected.has(a.id)) || p.y - q.y || p.x - q.x
      );
    });
    const rows: string[][] = [];
    let prev = -1;
    const maxRanks = Math.ceil(group.length / width) + 1;
    const fold =
      frame ||
      items.length > 8 ||
      new Set(sorted.map((m) => skeleton.node(m.id).y)).size > maxRanks;
    for (const item of sorted) {
      const y = skeleton.node(item.id).y;
      if (
        !rows.length ||
        rows.at(-1)!.length >= width ||
        (!fold && y !== prev && connected.has(item.id))
      )
        rows.push([]);
      rows.at(-1)!.push(item.id);
      prev = y;
    }
    const span = Math.max(...rows.map((row) => row.length));
    for (const row of rows) {
      row.forEach((id, k) => {
        const cross = k + (span - row.length) / 2;
        positions[id] = horizontal
          ? { x: rank * 348, y: cross * 120 }
          : { x: cross * 292, y: rank * 152 };
      });
      rank++;
    }
  }
  return positions;
}
