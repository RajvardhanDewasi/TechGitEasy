import { findings, defaults } from "./quality";
import type { Version } from "./revisions";

export function describeVersion({ project, r }: Version) {
  const g = r.graph!,
    q = r.quality!,
    modules = r.files.length;
  const complexity = q.functions.reduce((sum, f) => sum + f.complexity, 0);
  const metrics: Record<string, number> = {
    Modules: modules,
    Nodes: g.nodes.length,
    Dependencies: g.edges.filter((e) => e.type === "IMPORTS" && e.layer === "runtime").length,
    Complexity: complexity,
    Functions: q.functions.length,
    "Import cycles": g.cycles.modules.length,
  };
  const tests = r.testFiles ?? [];
  const cases = tests
    .flatMap((f) => f.definitions)
    .filter((x) => x.kind !== "describe" && x.confirmed && !x.disabled);
  const issues = findings(r, defaults);
  const ratio = (n: number, d: number) => (d ? Math.round((n / d) * 100) / 100 : null);
  Object.assign(metrics, {
    "Quality findings": issues.length,
    "Test files and candidates": tests.length,
    "Static cases": cases.length,
    "API routes": r.routes.length,
  });
  const normalized = {
    "Complexity / function": ratio(complexity, q.functions.length),
    "Runtime dependencies / module": ratio(metrics.Dependencies!, modules),
    "Findings / 1000 lines": ratio(
      1000 * issues.length,
      q.files.reduce((n, f) => n + f.lines, 0),
    ),
    "Cases / module": ratio(cases.length, modules),
  };
  const unique = (items: string[]) => [...new Set(items)].sort();
  return {
    repo: r.repo,
    snapshot: r.snapshot,
    status: r.status,
    metrics,
    normalized,
    technologies: unique(project.meta.technologies.map((x) => x.name)),
    packages: unique(project.meta.packages.map((x) => x.name + "@" + x.version)),
    quality: unique(issues.map((x) => x.rule + " · " + x.at.path + ":" + x.at.line)),
    tests: unique(cases.map((x) => x.at.path + ":" + x.at.line)),
    architecture: g.ranking.slice(0, 6).map((x) => g.nodes[x.node]!.at.path),
  };
}
type Index = Map<string, string>;
function architecture({ project, r }: Version) {
  const g = r.graph!,
    sources = new Map(project.files.map((f) => [f.path, f]));
  const names = new Map<string, number>();
  const ids = g.nodes.map((n) => {
    const name = [n.at.path, n.kind, n.label].join(" · ");
    const count = (names.get(name) ?? 0) + 1;
    names.set(name, count);
    return name + (count > 1 ? " #" + count : "");
  });
  const nodes: Index = new Map(),
    edges: Index = new Map();
  g.nodes.forEach((n, i) => {
    const file = sources.get(n.at.path);
    nodes.set(
      ids[i]!,
      n.key.startsWith("file:")
        ? (file?.hash ?? "")
        : (file?.code.slice(n.at.start, n.at.end) ?? ""),
    );
  });
  for (const e of g.edges) {
    const key = ids[e.from] + " → " + e.type + " → " + ids[e.to];
    const value =
      e.layer +
      " " +
      e.sites.map((s) => s.at.path + ":" + s.at.line + ":" + s.at.column).join(",");
    edges.set(key, (edges.get(key) ?? "") + value);
  }
  const cycles = g.cycles.modules
    .map((group) =>
      group
        .map((i) => g.nodes[i]!.at.path)
        .sort()
        .join(" · "),
    )
    .sort();
  return { nodes, edges, cycles };
}
function delta(a: Index, b: Index) {
  const added: string[] = [],
    removed: string[] = [],
    modified: string[] = [];
  for (const [key, value] of b)
    if (!a.has(key)) added.push(key);
    else if (a.get(key) !== value) modified.push(key);
  for (const key of a.keys()) if (!b.has(key)) removed.push(key);
  return { added, removed, modified };
}
export function evolution(left: Version, right: Version) {
  const a = architecture(left),
    b = architecture(right);
  const prior = new Set(a.cycles),
    next = new Set(b.cycles);
  return {
    sharedNodes: [...a.nodes.keys()].filter((k) => b.nodes.has(k)).length,
    sharedEdges: [...a.edges.keys()].filter((k) => b.edges.has(k)).length,
    left: describeVersion(left),
    right: describeVersion(right),
    nodes: delta(a.nodes, b.nodes),
    edges: delta(a.edges, b.edges),
    introduced: b.cycles.filter((c) => !prior.has(c)),
    resolved: a.cycles.filter((c) => !next.has(c)),
  };
}
export type Evolution = ReturnType<typeof evolution>;

export function roadmap({ project, r }: Version) {
  const g = r.graph!,
    files = new Map(
      g.nodes.filter((n) => n.kind === "File" || n.kind === "Test").map((n) => [n.at.path, n]),
    );
  const steps = new Map<string, { at: (typeof g.nodes)[number]["at"]; reason: string }>();
  function add(at: (typeof g.nodes)[number]["at"], reason: string) {
    if (files.has(at.path) && !steps.has(at.path)) steps.set(at.path, { at, reason });
  }
  for (const file of project.files)
    if (file.name === "package.json")
      try {
        const pkg = JSON.parse(file.code);
        for (const value of [pkg?.main, pkg?.module])
          if (typeof value === "string") {
            const target = files.get(file.path.slice(0, -12) + value.replace(/^\.\//, ""));
            if (target) add(target.at, "Declared package entry in " + file.path);
          }
      } catch {
        continue;
      }
  for (const s of r.symbols)
    if (s.roles.includes("Page")) add(s.at, "Page entry by framework convention");
  for (const route of r.routes)
    add(
      route.at,
      "Follow " + route.method + " " + (route.path ?? "computed path") + " from registration",
    );
  for (const [path, n] of files)
    if (n.kind === "File" && /(^|\/)(index|main|server|app)\.[cm]?[jt]sx?$/i.test(path))
      add(n.at, "Possible entry by filename convention");
  const dependencies = new Map<string, Set<string>>();
  for (const e of g.edges)
    if (e.type === "IMPORTS" && e.layer === "runtime") {
      const path = g.nodes[e.from]!.at.path,
        targets = dependencies.get(path) ?? new Set();
      targets.add(g.nodes[e.to]!.at.path);
      dependencies.set(path, targets);
    }
  const ranked = g.ranking.map((x) => g.nodes[x.node]!).filter((n) => n.kind === "File");
  for (const n of ranked.slice(0, 3))
    add(n.at, "Inspect a top PageRank module in the runtime import graph");
  for (const [path] of steps)
    for (const next of dependencies.get(path) ?? []) {
      const n = files.get(next);
      if (n?.kind === "File") add(n.at, "Imported by " + path);
    }
  for (const n of ranked) add(n.at, "Remaining module in PageRank order");
  for (const f of files.values())
    add(
      f.at,
      f.kind === "Test" ? "Review test evidence after its implementation" : "Inspect module",
    );
  return [...steps.values()];
}
