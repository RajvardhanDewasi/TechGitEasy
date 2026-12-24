export type Arc = { from: number; to: number };
export type Direction = "out" | "in";
export type Walk = { node: number; depth: number; via?: number; parent?: number };
// Vertices and edges are dense snapshot-local offsets. Filtering preserves original edge IDs.
export function network<T extends Arc>(
  size: number,
  edges: readonly T[],
  include: (edge: T) => boolean = () => true,
) {
  const out = Array.from({ length: size }, () => [] as number[]);
  const incoming = Array.from({ length: size }, () => [] as number[]);
  edges.forEach((e, i) => {
    if (!include(e)) return;
    if (!out[e.from] || !incoming[e.to]) throw Error("Dangling graph endpoint");
    out[e.from]!.push(i);
    incoming[e.to]!.push(i);
  });
  const next = (i: number, d: Direction) => (d === "out" ? edges[i]!.to : edges[i]!.from);
  const adjacent = (node: number, d: Direction = "out") =>
    (d === "out" ? out : incoming)[node] ?? [];
  function walk(
    start: number,
    d: Direction = "out",
    maxDepth = Infinity,
    order: "bfs" | "dfs" = "bfs",
    stop?: number,
  ) {
    if (!out[start] || maxDepth < 0) return [];
    const seen = new Set<number>(),
      pending: Walk[] = [{ node: start, depth: 0 }],
      rows: Walk[] = [];
    let cursor = 0;
    while (cursor < pending.length) {
      const row = order === "dfs" ? pending.pop()! : pending[cursor++]!;
      if (seen.has(row.node)) continue;
      seen.add(row.node);
      rows.push(row);
      if (row.node === stop) break;
      if (row.depth >= maxDepth) continue;
      for (const i of adjacent(row.node, d)) {
        const node = next(i, d);
        if (!seen.has(node))
          pending.push({ node, depth: row.depth + 1, via: i, parent: row.node });
      }
    }
    return rows;
  }
  function shortest(start: number, end: number, d: Direction = "out", maxDepth = Infinity) {
    const rows = walk(start, d, maxDepth, "bfs", end);
    const byNode = new Map(rows.map((r) => [r.node, r]));
    let current = byNode.get(end);
    if (!current) return null;
    const path: number[] = [];
    while (current?.via !== undefined) {
      path.push(current.via);
      current = byNode.get(current.parent!);
    }
    return path.reverse();
  }
  return {
    size,
    edges,
    out,
    incoming,
    adjacent,
    next,
    walk,
    shortest,
    dependencies: (id: number, depth = 1) => walk(id, "out", depth).slice(1),
    dependents: (id: number, depth = 1) => walk(id, "in", depth).slice(1),
    neighborhood: (id: number, depth = 1) => {
      const nodes = new Set(
        [...walk(id, "in", depth), ...walk(id, "out", depth)].map((r) => r.node),
      );
      return {
        nodes: [...nodes],
        edges: [...nodes].flatMap((n) => out[n]!.filter((i) => nodes.has(edges[i]!.to))),
      };
    },
  };
}
type Network = ReturnType<typeof network>;
// Iterative Tarjan. A child lowers its parent's lowlink only when its frame closes.
export function components(g: Network, roots: Iterable<number> = g.out.keys()) {
  const index = new Int32Array(g.size).fill(-1),
    low = new Int32Array(g.size),
    active = new Uint8Array(g.size);
  const group = new Int32Array(g.size).fill(-1),
    stack: number[] = [],
    groups: number[][] = [];
  const frames: { v: number; cursor: number }[] = [];
  let seq = 0;
  function enter(v: number) {
    index[v] = low[v] = seq++;
    active[v] = 1;
    stack.push(v);
    frames.push({ v, cursor: 0 });
  }
  for (const root of roots) {
    if (index[root] !== -1) continue;
    enter(root);
    while (frames.length) {
      const frame = frames.at(-1)!,
        v = frame.v;
      const i = g.out[v]![frame.cursor++];
      if (i !== undefined) {
        const w = g.edges[i]!.to;
        if (index[w] === -1) enter(w);
        else if (active[w]) low[v] = Math.min(low[v]!, index[w]!);
        continue;
      }
      frames.pop();
      const parent = frames.at(-1);
      if (parent) low[parent.v] = Math.min(low[parent.v]!, low[v]!);
      if (index[v] === low[v]) {
        const members: number[] = [];
        let w: number;
        do {
          w = stack.pop()!;
          active[w] = 0;
          group[w] = groups.length;
          members.push(w);
        } while (w !== v);
        groups.push(members);
      }
    }
  }
  // Tarjan emits sink components first. Reverse for source-first order.
  const dag = groups.map(() => new Set<number>());
  for (const [id, members] of groups.entries())
    for (const v of members)
      for (const i of g.out[v]!) {
        const target = group[g.edges[i]!.to]!;
        if (target !== id) dag[id]!.add(target);
      }
  const cycles = groups.filter(
    (m) => m.length > 1 || g.out[m[0]!]!.some((i) => g.edges[i]!.to === m[0]),
  );
  return {
    groups,
    group,
    cycles,
    dag: dag.map((row) => [...row]),
    order: [...groups.keys()].reverse(),
  };
}
// PageRank over the closed module projection. Redistribute dangling mass uniformly.
export function pageRank(g: Network, modules: number[], damping = 0.85) {
  const n = modules.length;
  if (!n) return { ranking: [], iterations: 0, converged: true };
  let scores = new Float64Array(g.size),
    next = new Float64Array(g.size),
    iterations = 0,
    converged = false;
  const targets = modules.map((v) => [...new Set(g.out[v]!.map((i) => g.edges[i]!.to))]);
  for (const v of modules) scores[v] = 1 / n;
  for (let step = 0; step < 80; step++) {
    iterations++;
    for (const v of modules) next[v] = 0;
    let sink = 0,
      delta = 0;
    modules.forEach((v, i) => {
      const to = targets[i]!;
      if (!to.length) sink += scores[v]!;
      else for (const w of to) next[w] = next[w]! + (damping * scores[v]!) / to.length;
    });
    for (const v of modules) {
      next[v] = next[v]! + (1 - damping + damping * sink) / n;
      delta += Math.abs(next[v]! - scores[v]!);
    }
    const previous = scores;
    scores = next;
    next = previous;
    if (delta < 1e-9) {
      converged = true;
      break;
    }
  }
  const ranking = modules
    .map((node) => ({ node, score: scores[node]! }))
    .sort((a, b) => b.score - a.score || a.node - b.node);
  return { ranking, iterations, converged };
}
