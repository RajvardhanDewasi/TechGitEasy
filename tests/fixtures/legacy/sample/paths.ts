import { entity, fileOf, imports, type Relation, type Snapshot } from "./repository";

export interface Hit {
  id: string;
  path: Relation[];
  inferred: boolean;
}
// BFS marks on discovery. Traverse resolved edges first so an inference never masks a verified path.
// Each pass visits O(V + E) plus space/time for the returned paths.
export function trace(edges: Relation[], start: string, reverse = true, max = Infinity): Hit[] {
  function walk(include: boolean) {
    const adj = new Map<string, Relation[]>();
    for (const e of edges) {
      if (e.inferred && !include) continue;
      const key = reverse ? e.to : e.from;
      if (!adj.has(key)) adj.set(key, []);
      adj.get(key)!.push(e);
    }
    const seen = new Set([start]);
    const queue: Hit[] = [{ id: start, path: [], inferred: false }];
    for (const step of queue) {
      if (step.path.length >= max) continue;
      for (const e of adj.get(step.id) ?? []) {
        const id = reverse ? e.from : e.to;
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push({
          id,
          path: reverse ? [e, ...step.path] : [...step.path, e],
          inferred: step.inferred || e.inferred,
        });
      }
    }
    return queue.slice(1);
  }
  const resolved = walk(false);
  const reached = new Set(resolved.map((h) => h.id));
  return resolved.concat(walk(true).filter((h) => !reached.has(h.id)));
}
// Tiny sample only. Group mutually reachable files by repeated reachability.
export function cycles(s: Snapshot) {
  const graph = imports(s);
  const reachable = new Map(
    s.files.map((f) => [f.id, new Set(trace(graph, f.id).map((h) => h.id))]),
  );
  const seen = new Set<string>();
  const groups: string[][] = [];
  for (const [id, others] of reachable) {
    if (seen.has(id)) continue;
    const group = [id, ...Array.from(others).filter((x) => reachable.get(x)?.has(id))];
    if (group.length > 1 || graph.some((e) => e.to === id && e.from === id)) groups.push(group);
    group.forEach((x) => seen.add(x));
  }
  return groups;
}
export function site(s: Snapshot, e: Relation) {
  return fileOf(s, e.from).path + ":" + e.line;
}
export function explain(s: Snapshot, h: Hit) {
  return h.path
    .map(
      (e) =>
        entity(s, e.from).name +
        " " +
        e.type +
        " " +
        entity(s, e.to).name +
        " (" +
        site(s, e) +
        ")",
    )
    .join(" → ");
}
