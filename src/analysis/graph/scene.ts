import type { Architecture, Component } from "./architecture";
import { network } from "./network";
import type { Graph, Vertex } from "./build";
import { topology, type Topology } from "./service";
export const views = [
  "System",
  "Module",
  "Detailed",
  "Architecture",
  "Directories",
  "Files",
  "Functions",
  "API",
  "Tests",
  "All",
] as const;
export type View = (typeof views)[number];
export type Options = {
  view: View;
  category?: string;
  branch?: string;
  leaf?: string;
  limit?: number;
  columns?: number;
  expanded: string[];
  kind: string;
  relation: string;
  horizontal: boolean;
  selected: string;
  target: string;
  depth: number;
  direction: "in" | "out" | "both";
  focus: boolean;
  cycles: boolean;
  connected?: boolean;
};
export const defaults: Options = {
  view: "Architecture",
  expanded: [],
  kind: "",
  relation: "",
  horizontal: false,
  selected: "",
  target: "",
  depth: 1,
  direction: "both",
  focus: false,
  cycles: false,
};
export type Point = { x: number; y: number };
export type Source = Topology & {
  architecture?: Architecture;
  nodes: { kind: Vertex["kind"]; file: string; dir: string }[];
  cycles: Graph["cycles"];
};
export function source(g: Graph): Source {
  return {
    ...topology(g),
    nodes: g.nodes.map((n) => ({
      kind: n.kind,
      file: n.at.file,
      dir: n.at.path.split("/").slice(0, -1).join("/") || "(root)",
    })),
    cycles: g.cycles,
  };
}
export type Item = {
  id: string;
  members: number[];
  component?: Component;
  frame?: string;
  incoming?: number;
  dir?: string;
  distance?: number;
  cycle: boolean;
};
export type Wire = {
  from: string;
  to: string;
  ids: number[];
  layers?: Graph["edges"][number]["layer"][];
  cycle: boolean;
  path: boolean;
  distance?: number;
};
export type Scene = {
  items: Item[];
  wires: Wire[];
  total: number;
  links: number;
  path: number[] | null;
  positions: Record<string, Point>;
  routes?: Record<string, Point[]>;
  isolated?: number;
  arc?: boolean;
};
export const vertex = (i: number) => "n" + i;
function prepare(data: Source, o: Options) {
  const { nodes, edges } = data,
    files = new Map<string, number>(),
    dirs = new Map<string, string>();
  const allowed = new Set<number>(),
    members = new Map<string, Item>(),
    mapping = new Map<number, string>();
  const open = new Set(o.expanded);
  const cyclic = new Map<number, number>();
  [...data.cycles.modules, ...data.cycles.calls].forEach((group, k) =>
    group.forEach((i) => cyclic.set(i, k)),
  );
  const isCycle = (i: number) => {
    const e = edges[i]!;
    return (
      e.layer === "runtime" &&
      (e.type === "CALLS" || e.type === "IMPORTS") &&
      cyclic.has(e.from) &&
      cyclic.get(e.from) === cyclic.get(e.to)
    );
  };
  nodes.forEach((n, i) => {
    if (n.kind === "File" || n.kind === "Test") {
      files.set(n.file, i);
      if (!dirs.has(n.dir)) dirs.set(n.dir, "d" + i);
    }
  });
  const api = o.view === "API",
    tests = o.view === "Tests";
  nodes.forEach((n, i) => {
    if (
      (api && n.kind === "API") ||
      (tests && files.has(n.file) && nodes[files.get(n.file)!]?.kind === "Test")
    )
      allowed.add(i);
  });
  if (api || tests) {
    const seeds = new Set(allowed);
    for (const e of edges)
      if (seeds.has(e.from) || seeds.has(e.to)) {
        allowed.add(e.from);
        allowed.add(e.to);
      }
  }
  const group = o.view === "Directories" || (o.view === "Architecture" && files.size > 20);
  function include(i: number, id = vertex(i)) {
    const n = nodes[i]!;
    if (o.kind && o.kind !== n.kind) return;
    if (o.cycles && !cyclic.has(i)) return;
    if (!members.has(id))
      members.set(id, {
        id,
        members: [],
        dir: id.startsWith("d") ? n.dir : undefined,
        cycle: false,
      });
    const m = members.get(id)!;
    if (mapping.has(i)) return;
    m.members.push(i);
    m.cycle ||= cyclic.has(i);
    mapping.set(i, id);
  }
  // Open small families in the unscoped module overview. Prefer router groups.
  // Bigger families stay as one drillable parent, never a truncated set of children.
  const folded = new Set<string>();
  if (data.architecture && o.view === "Module" && !o.branch && !o.category) {
    const families = new Map<string, number>();
    for (const c of Object.values(data.architecture.groups))
      if (c.parent && c.category !== "Tests")
        families.set(c.parent, (families.get(c.parent) ?? 0) + 1);
    let free = 14 - families.size;
    const api = (id: string) => Number(data.architecture!.groups[id]!.category === "API Layer");
    for (const [id, count] of [...families].sort(
      ([a, x], [b, y]) => api(b) - api(a) || x - y,
    )) {
      if (count - 1 > free) folded.add(id);
      else free -= count - 1;
    }
  }
  nodes.forEach((n, i) => {
    const arch = data.architecture;
    if (arch) {
      const system = arch.system[i]!,
        unit = arch.modules[i]!,
        c = arch.groups[system]!;
      if (o.category && c.category !== o.category && arch.groups[unit]?.category !== o.category)
        return;
      if ((o.branch && o.branch !== system) || (o.leaf && o.leaf !== unit)) return;
      if (o.view === "System" || o.view === "Module") {
        // The two architectural lenses are partitions, never expanded raw vertices.
        // This also applies to stale expansion IDs in stored preferences.
        if (c.category === "Tests" && o.category !== "Tests") return;
        const id = o.view === "System" || folded.has(system) ? system : unit;
        include(i, id);
        const m = members.get(id);
        if (m) m.component = arch.groups[id];
        return;
      }
      // Leaf drill shows source owners. Endpoints remain inspectable through the group.
      if (o.leaf && n.kind === "API") {
        const owner = files.get(n.file);
        if (o.view === "Files" && owner !== undefined && !mapping.has(owner)) include(owner);
        return;
      }
    }
    const f = files.get(n.file)!,
      file = i === f,
      dir = dirs.get(n.dir)!;
    if (
      o.view === "Detailed" ||
      o.view === "All" ||
      ((api || tests) && allowed.has(i)) ||
      (o.view === "Functions" &&
        ["Method", "Function", "Constructor", "Arrow", "Class", "Getter", "Setter"].includes(
          n.kind,
        ))
    )
      include(i);
    if (["Architecture", "Directories", "Files"].includes(o.view)) {
      if (file) include(i, group && !open.has(dir) && !o.cycles ? dir : vertex(i));
      else if (
        open.has(vertex(f)) ||
        (o.view === "Architecture" && ["API", "Database"].includes(n.kind))
      )
        include(i);
    }
  });
  const all = [...members.values()],
    idx = new Map(all.map((m, i) => [m.id, i]));
  const wires = new Map<string, Wire>();
  edges.forEach((e, i) => {
    if ((o.relation && o.relation !== e.type) || (o.cycles && !isCycle(i))) return;
    const from = mapping.get(e.from),
      to = mapping.get(e.to);
    if (!from || !to || (from === to && e.from !== e.to)) return;
    const grouped = members.get(from)?.component || members.get(to)?.component;
    if (grouped && (from === to || e.layer === "structure" || e.type === "DEFINES")) return;
    const key = grouped ? from + "-" + to : [from, to, e.type, e.layer].join("-");
    if (!wires.has(key)) wires.set(key, { from, to, ids: [], cycle: isCycle(i), path: false });
    if (grouped) {
      const layers = (wires.get(key)!.layers ??= []);
      if (!layers.includes(e.layer)) layers.push(e.layer);
    }
    wires.get(key)!.ids.push(i);
    wires.get(key)!.cycle ||= isCycle(i);
  });
  const rows = [...wires.values()];
  for (const w of rows) {
    const m = members.get(w.to)!;
    m.incoming = (m.incoming ?? 0) + w.ids.length;
  }
  const g = network(
    all.length,
    rows.map((w) => ({ from: idx.get(w.from)!, to: idx.get(w.to)! })),
  );
  const connected = new Set(rows.flatMap((w) => [w.from, w.to]));
  return { all, idx, rows, g, connected };
}

// Only structural filters change the projected topology. Keep highlighting transient.
export function projector(data: Source) {
  let previous: string | undefined, cache: ReturnType<typeof prepare> | undefined;
  return (options: Options) => {
    const key = JSON.stringify([
      options.view,
      options.category,
      options.branch,
      options.leaf,
      options.expanded,
      options.kind,
      options.relation,
      options.cycles,
    ]);
    if (!cache || previous !== key) {
      cache = prepare(data, options);
      previous = key;
    }
    return highlight(cache, options);
  };
}
export function project(data: Source, o: Options) {
  return highlight(prepare(data, o), o);
}
function highlight(
  { all: base, idx, rows: linksBase, g, connected }: ReturnType<typeof prepare>,
  o: Options,
) {
  const all = base.map((m) => ({ ...m })),
    rows = linksBase.map((w) => ({ ...w }));
  const start = idx.get(o.selected),
    end = idx.get(o.target);
  const path = start !== undefined && end !== undefined ? g.shortest(start, end) : null;
  const priority = new Set<string>();
  if (start !== undefined) {
    priority.add(o.selected);
    if (end !== undefined) priority.add(o.target);
    for (const i of path ?? []) {
      const w = rows[i]!;
      w.path = true;
      priority.add(w.to);
    }
    for (const d of ["in", "out"] as const)
      if (o.direction === d || o.direction === "both") {
        for (const r of g.walk(start, d, o.depth)) {
          const item = all[r.node]!;
          item.distance = Math.min(item.distance ?? Infinity, r.depth);
          priority.add(item.id);
          if (r.depth < o.depth)
            for (const i of g.adjacent(r.node, d))
              rows[i]!.distance = Math.min(rows[i]!.distance ?? Infinity, r.depth + 1);
        }
      }
  }
  const filtered = all.filter(
    (m) =>
      (!o.focus || start === undefined || priority.has(m.id)) &&
      (!o.connected || connected.has(m.id) || priority.has(m.id)),
  );
  const limit = o.limit ?? 300;
  const visible =
    filtered.length > limit
      ? new Set(
          [
            ...priority,
            ...filtered.filter((m) => m.frame).map((m) => m.id),
            ...filtered.map((x) => x.id),
          ].slice(0, limit),
        )
      : new Set(filtered.map((m) => m.id));
  const items = filtered.filter((m) => visible.has(m.id));
  const links = rows.filter((w) => visible.has(w.from) && visible.has(w.to));
  const shown =
    links.length > 600
      ? links
          .sort(
            (a, b) =>
              Number(b.path) - Number(a.path) ||
              (a.distance ?? Infinity) - (b.distance ?? Infinity),
          )
          .slice(0, 600)
      : links;
  return {
    items,
    wires: shown,
    total: filtered.length,
    isolated: all.length - connected.size,
    links: rows.length,
    path: path?.map((i) => rows[i]!.ids[0]!) ?? null,
  };
}
