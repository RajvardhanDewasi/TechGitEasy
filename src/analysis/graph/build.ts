import type { Result, Span, Progress, Kind, Site } from "../semantic/model";
import { category } from "@/ingestion/scan";
import { components, network, pageRank } from "./network";
export const graphVersion = "6.0.0";
export type Relation =
  | "IMPORTS"
  | "EXPORTS"
  | "DEFINES"
  | "CALLS"
  | "EXTENDS"
  | "IMPLEMENTS"
  | "REQUESTS"
  | "HANDLED_BY"
  | "READS_FROM"
  | "WRITES_TO"
  | "TESTS";
export type Layer = "runtime" | "type" | "inferred" | "structure";
export type Vertex = {
  key: string;
  kind: Kind | "File" | "Test" | "API" | "Database";
  label: string;
  at: Span;
  incoming: number;
  outgoing: number;
};
export type Evidence = { at: Span; rule: string; detail?: string };
export type Edge = {
  from: number;
  to: number;
  type: Relation;
  layer: Layer;
  sites: Evidence[];
};
export type Graph = ReturnType<typeof buildGraph>;
const fileKey = (id: string) => "file:" + id;
const routeKey = (id: string) => "api:" + id;
export function buildGraph(r: Result, progress: Progress = () => {}) {
  const start = performance.now();
  const { repo, snapshot, manifest, mode } = r;
  const nodes: Vertex[] = [],
    edges: Edge[] = [],
    unresolved: Evidence[] = [];
  const lookup = new Map<string, number>(),
    links = new Map<string, Edge>(),
    seen = new Set<string>();
  const files = new Map(r.files.map((f) => [f.path, f.id]));
  const symbols = new Map(r.symbols.map((s) => [s.id, s]));
  function check(at: Span) {
    if (at.repo !== repo || at.snapshot !== snapshot || files.get(at.path) !== at.file)
      throw Error("Mismatched source");
  }
  function add(key: string, kind: Vertex["kind"], label: string, at: Span) {
    check(at);
    if (lookup.has(key)) return;
    lookup.set(key, nodes.length);
    nodes.push({ key, kind, label, at, incoming: 0, outgoing: 0 });
  }
  function link(
    a: string,
    b: string,
    type: Relation,
    layer: Layer,
    at: Span,
    rule: string,
    detail?: string,
  ) {
    check(at);
    const from = lookup.get(a),
      to = lookup.get(b);
    if (from === undefined || to === undefined) throw Error("Missing graph node");
    const key = [from, to, type, layer].join("/");
    const site = [key, at.file, at.start, at.end].join("/");
    if (seen.has(site)) return;
    seen.add(site);
    let edge = links.get(key);
    if (!edge) {
      edge = { from, to, type, layer, sites: [] };
      links.set(key, edge);
      edges.push(edge);
      nodes[from]!.outgoing++;
      nodes[to]!.incoming++;
    }
    edge.sites.push({ at, rule, detail });
  }
  function missing(s: Site) {
    check(s.at);
    unresolved.push({ at: s.at, rule: s.evidence, detail: s.text });
  }
  const owner = (s: Site) => s.owner ?? fileKey(s.at.file);
  progress("Indexing graph nodes");
  const tests = new Set(r.testFiles?.map((f) => f.path));
  for (const f of r.files)
    add(
      fileKey(f.id),
      tests.has(f.path) || category(f.path).kind === "Test" ? "Test" : "File",
      f.path,
      {
        repo,
        snapshot,
        file: f.id,
        path: f.path,
        line: 1,
        endLine: 1,
        column: 1,
        endColumn: 1,
        start: 0,
        end: 0,
      },
    );
  const modules = [...nodes.keys()];
  for (const s of r.symbols) {
    add(s.id, s.kind, s.qualified, s.at);
    link(
      fileKey(s.at.file),
      s.id,
      "DEFINES",
      "structure",
      s.at,
      s.evidence[0] ?? "Declaration",
    );
  }
  progress("Linking dependencies");
  for (const b of [...r.imports, ...r.exports.filter((e) => e.specifier)]) {
    const typeOnly =
      b.typeOnly || ["Interface", "Type"].includes(symbols.get(b.target ?? "")?.kind ?? "");
    if (b.status === "internal" && b.path && files.has(b.path))
      link(
        fileKey(b.at.file),
        fileKey(files.get(b.path)!),
        "IMPORTS",
        typeOnly ? "type" : "runtime",
        b.at,
        b.evidence,
        b.specifier,
      );
    else if (["computed", "missing", "unresolved"].includes(b.status)) missing(b);
  }
  for (const e of r.exports) {
    const target = e.target && symbols.get(e.target);
    if (target && (e.status === "resolved" || e.status === "internal"))
      link(
        fileKey(e.at.file),
        target.id,
        "EXPORTS",
        e.typeOnly || ["Interface", "Type"].includes(target.kind) ? "type" : "structure",
        e.at,
        e.evidence,
        e.local,
      );
    else if (e.status === "internal" && e.kind === "Star" && e.path && files.has(e.path))
      link(
        fileKey(e.at.file),
        fileKey(files.get(e.path)!),
        "EXPORTS",
        e.typeOnly ? "type" : "structure",
        e.at,
        e.evidence,
        e.specifier,
      );
  }
  const registered = new Map<string, Site>();
  for (const ref of r.refs) {
    if (
      ref.kind === "Test callback" &&
      ref.target &&
      nodes[lookup.get(fileKey(ref.at.file))!]?.kind === "Test"
    )
      registered.set(ref.target, ref);
    if (ref.kind !== "Implements" && ref.kind !== "Extends") continue;
    if (mode === "semantic" && ref.target && ref.owner && ref.status === "resolved")
      link(
        ref.owner,
        ref.target,
        ref.kind === "Extends" ? "EXTENDS" : "IMPLEMENTS",
        ref.typeOnly || ref.kind === "Implements" ? "type" : "runtime",
        ref.at,
        ref.evidence,
      );
    else missing(ref);
  }
  for (const c of r.calls) {
    if (mode !== "semantic" || !c.target || c.status !== "resolved") {
      missing(c);
      continue;
    }
    link(owner(c), c.target, "CALLS", "runtime", c.at, c.evidence, c.text);
    const test = registered.get(owner(c));
    if (test && test.at.file === c.at.file)
      link(
        fileKey(c.at.file),
        c.target,
        "TESTS",
        "inferred",
        c.at,
        "Registered callback at line " + test.at.line,
        c.text,
      );
  }
  for (const route of r.routes) {
    const key = routeKey(route.id);
    add(key, "API", route.method + " " + (route.path ?? "computed path"), route.at);
    link(fileKey(route.at.file), key, "DEFINES", "structure", route.at, route.evidence);
    if (route.target && mode === "semantic")
      link(
        key,
        route.target,
        "HANDLED_BY",
        route.framework === "Express" ? "runtime" : "inferred",
        route.at,
        route.evidence,
        route.controller,
      );
    else
      unresolved.push({ at: route.at, rule: "Unresolved handler", detail: route.controller });
  }
  for (const q of r.requests) {
    if (!q.matches.length) missing(q);
    for (const id of q.matches) {
      let from = owner(q);
      // Attribute a nested event callback to its nearest component and retain the actual site.
      let s = symbols.get(from);
      for (let depth = 0; s && depth < 512; depth++) {
        if (s.roles.includes("React component")) {
          from = s.id;
          break;
        }
        s = s.parent ? symbols.get(s.parent) : undefined;
      }
      link(from, routeKey(id), "REQUESTS", "inferred", q.at, q.evidence, q.text);
    }
  }
  for (const o of r.operations) {
    const key = "model:" + o.model;
    add(key, "Database", o.model, o.at);
    link(
      owner(o),
      key,
      ["Read", "Aggregate", "Count"].includes(o.action) ? "READS_FROM" : "WRITES_TO",
      "inferred",
      o.at,
      o.evidence,
      o.operation,
    );
  }
  progress("Finding circular dependencies");
  const imports = network(
    nodes.length,
    edges,
    (e) => e.layer === "runtime" && e.type === "IMPORTS",
  );
  const calls = network(nodes.length, edges, (e) => e.type === "CALLS");
  const cycles = {
    modules: components(imports, modules).cycles,
    calls: components(calls).cycles,
  };
  progress("Ranking modules");
  const { ranking, iterations, converged } = pageRank(imports, modules);
  const count = (type: Relation) => edges.filter((e) => e.type === type).length;
  const stats = {
    nodes: nodes.length,
    edges: edges.length,
    imports: count("IMPORTS"),
    calls: count("CALLS"),
    inferred: edges.filter((e) => e.layer === "inferred").length,
    typeOnly: edges.filter((e) => e.layer === "type").length,
    unresolved: unresolved.length,
    moduleCycles: cycles.modules.length,
    callCycles: cycles.calls.length,
  };
  return {
    version: graphVersion,
    engine: r.version,
    repo,
    snapshot,
    manifest,
    mode,
    completed: r.completed,
    nodes,
    edges,
    cycles,
    ranking,
    iterations,
    converged,
    unresolved,
    stats,
    duration: Math.round((performance.now() - start) * 100) / 100,
  };
}
export function validGraph(g: Graph | undefined, r: Result): g is Graph {
  if (
    !g ||
    g.version !== graphVersion ||
    g.engine !== r.version ||
    g.repo !== r.repo ||
    g.snapshot !== r.snapshot ||
    g.manifest !== r.manifest ||
    g.mode !== r.mode ||
    g.completed !== r.completed ||
    !Array.isArray(g.nodes) ||
    !Array.isArray(g.edges) ||
    g.nodes.length !== g.stats?.nodes ||
    g.edges.length !== g.stats.edges
  )
    return false;
  const files = new Map(r.files.map((f) => [f.path, f.id]));
  const valid = (at: Span) =>
    at?.snapshot === r.snapshot &&
    files.has(at.path) &&
    Number.isSafeInteger(at.start) &&
    Number.isSafeInteger(at.end) &&
    at.repo === r.repo &&
    files.get(at.path) === at.file &&
    at.start >= 0 &&
    at.end >= at.start;
  const id = (i: number) => Number.isInteger(i) && !!g.nodes[i];
  return (
    new Set(g.nodes.map((n) => n?.key)).size === g.nodes.length &&
    g.nodes.every(
      (n) => typeof n?.key === "string" && valid(n.at) && typeof n.label === "string",
    ) &&
    g.edges.every(
      (e) =>
        id(e?.from) &&
        id(e.to) &&
        Array.isArray(e.sites) &&
        e.sites.length > 0 &&
        e.sites.every((s) => valid(s?.at)),
    ) &&
    Array.isArray(g.ranking) &&
    g.ranking.every((x) => id(x?.node)) &&
    Array.isArray(g.cycles?.modules) &&
    g.cycles.modules.every((c) => Array.isArray(c) && c.every(id)) &&
    Array.isArray(g.cycles?.calls) &&
    g.cycles.calls.every((c) => Array.isArray(c) && c.every(id)) &&
    Array.isArray(g.unresolved) &&
    g.unresolved.every((x) => valid(x?.at))
  );
}
