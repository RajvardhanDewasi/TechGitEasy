import { network } from "../graph/network";
import type { Graph, Edge } from "../graph/build";
import type { Result } from "../semantic/model";
import type { Change } from "./compare";
export const priorities = ["Critical", "High", "Medium", "Low", "Unknown"] as const;
export type Priority = (typeof priorities)[number];
export type Layer = "Runtime" | "Inferred" | "Type only" | "File import" | "Type import";
export type Finding = {
  node: number;
  seed: number;
  layer: Layer;
  path: number[];
  test: boolean;
  component: boolean;
  priority: Priority;
  reason: string;
};
export type Trace = {
  seeds: number[];
  rows: Finding[];
  operations: number[];
  warnings: string[];
  partial: boolean;
  priority: Priority;
  reason: string;
  tests: string[];
};
export type Settings = { node: number; depth: number; change: number };
const file = (key: string) => key.startsWith("file:");
export function trace(r: Result, options: Settings, edits?: Change[], base = false): Trace {
  const g = r.graph!;
  const { nodes, edges } = g;
  const { depth, node } = options;
  if (!Number.isInteger(depth) || depth < 1 || depth > 12) throw Error("Invalid depth");
  const ids = new Map(nodes.map((n, i) => [n.key, i])),
    modules = new Map<string, number>(),
    tests = new Set<string>();
  const declarations = new Map(r.symbols.map((d) => [d.id, d]));
  nodes.forEach((n, i) => {
    if (file(n.key)) modules.set(n.at.path, i);
    if (n.kind === "Test") tests.add(n.at.path);
  });
  const semantic = new Set<number>(),
    files = new Set<number>(),
    expand = new Set<string>(),
    breaking = new Set<number>();
  const warnings: string[] = [];
  let unknown = false;
  function seed(i: number, whole: boolean, signature = false) {
    const n = nodes[i];
    if (!n) throw Error("Unknown component");
    const path = n.at.path;
    const mod = modules.get(path);
    if (mod !== undefined) files.add(mod);
    if (file(n.key)) {
      if (whole) expand.add(path);
    } else semantic.add(i);
    if (signature) breaking.add(i);
  }
  if (!edits) seed(node, true);
  else
    for (const c of edits) {
      if (c.ambiguous) {
        unknown = true;
        continue;
      }
      if (c.detail === "Comment only" || c.detail === "Formatting") continue;
      const key = base ? c.old : c.next,
        path = base ? c.before : c.after;
      if (c.scope === "Declaration") {
        if (key) {
          const i = ids.get(key);
          if (i === undefined) unknown = true;
          else
            seed(
              i,
              false,
              c.detail === "Signature" || c.kind === "Deleted" || c.kind === "Renamed",
            );
        }
      } else if (path) {
        const i = modules.get(path);
        if (i === undefined) unknown = true;
        else seed(i, c.kind !== "Modified" || edits.length === 1);
      }
    }
  nodes.forEach((n, i) => {
    if (expand.has(n.at.path) && !file(n.key)) semantic.add(i);
    const parent = declarations.get(n.key)?.parent;
    if (
      parent &&
      semantic.has(ids.get(parent) ?? -1) &&
      declarations.get(parent)?.kind === "Class"
    )
      semantic.add(i);
  });
  const seeds = [...new Set([...semantic, ...files])];
  if (edits && !seeds.length && !unknown)
    warnings.push(
      "No propagating change on this side. Check the other revision and any comment or formatting edits.",
    );
  if (unknown)
    warnings.push("Ambiguous match or unsupported source. Review the diff manually.");
  if (r.status !== "complete")
    warnings.push(
      "Analysis is " + r.status + ". Missing or dynamic links can hide dependents.",
    );
  if (g.unresolved.length)
    warnings.push(
      g.unresolved.length + " unresolved graph sites across this snapshot. No target assumed.",
    );
  const rows: Finding[] = [],
    runtime = new Map<number, number>(),
    reach = new Map<number, number>();
  let cut = false;
  const allowed = (e: Edge) =>
    [
      "CALLS",
      "EXTENDS",
      "IMPLEMENTS",
      "HANDLED_BY",
      "REQUESTS",
      "READS_FROM",
      "WRITES_TO",
    ].includes(e.type);
  function pass(layer: Layer, roots: Set<number>, include: (e: Edge) => boolean) {
    if (!roots.size) return;
    const net = network(nodes.length, edges, include);
    type Step = { node: number; seed: number; path: number[] };
    const queue: Step[] = Array.from(roots, (node) => ({ node, seed: node, path: [] }));
    const seen = new Set(roots);
    for (let j = 0; j < queue.length; j++) {
      const step = queue[j]!;
      for (const id of net.adjacent(step.node, "in")) {
        const e = edges[id]!,
          i = e.from;
        if (seen.has(i)) continue;
        if (step.path.length >= depth) {
          cut = true;
          continue;
        }
        seen.add(i);
        const path = [...step.path, id],
          seed = step.seed;
        queue.push({ node: i, seed, path });
        if (layer === "Runtime" || layer === "File import") runtime.set(i, path.length);
        else if (path.length >= (runtime.get(i) ?? Infinity)) continue;
        const n = nodes[i]!,
          test = tests.has(n.at.path);
        if (layer === "Runtime") reach.set(seed, (reach.get(seed) ?? 0) + 1);
        rows.push({
          node: i,
          seed,
          path,
          layer,
          test,
          component: !!declarations.get(n.key)?.roles.includes("React component"),
          priority: "Unknown",
          reason: "",
        });
      }
    }
  }
  pass("Runtime", semantic, (e) => allowed(e) && e.layer === "runtime");
  pass("Inferred", semantic, (e) => allowed(e) && e.layer !== "type");
  pass("Type only", semantic, (e) => allowed(e) && e.layer !== "inferred");
  runtime.clear();
  pass("File import", files, (e) => e.type === "IMPORTS" && e.layer === "runtime");
  pass("Type import", files, (e) => e.type === "IMPORTS");
  if (cut) warnings.push("Depth limit reached. Further dependents may exist.");
  const critical = (i: number) =>
    breaking.has(i) && !!declarations.get(nodes[i]!.key)?.exported && (reach.get(i) ?? 0) >= 2;
  for (const row of rows) {
    const n = nodes[row.node]!,
      direct = row.path.length === 1;
    const signature = breaking.has(row.seed),
      pub = declarations.get(n.key)?.exported || n.kind === "API";
    const [priority, reason]: [Priority, string] =
      row.layer !== "Runtime"
        ? ["Low", row.layer + " evidence only on this path. Verify the connection."]
        : direct && critical(row.seed)
          ? [
              "Critical",
              "Direct dependent of an exported contract change with at least two resolved dependents.",
            ]
          : direct && signature
            ? [
                "High",
                "Direct dependent of a changed signature, removed or renamed declaration.",
              ]
            : pub
              ? ["High", "Resolved path reaches a public declaration or API."]
              : direct
                ? ["Medium", "One resolved dependency hop."]
                : ["Low", "Indirect internal dependency."];
    row.priority = priority;
    row.reason = reason;
  }
  const affected = new Set([
    ...files,
    ...semantic,
    ...rows.filter((x) => x.layer === "Runtime" || x.layer === "Inferred").map((x) => x.node),
  ]);
  const operations: number[] = [];
  edges.forEach((e, i) => {
    if (affected.has(e.from) && (e.type === "READS_FROM" || e.type === "WRITES_TO"))
      operations.push(i);
  });
  const partial = cut || unknown || r.status !== "complete" || !!g.unresolved.length;
  const [priority, reason]: [Priority, string] = unknown
    ? ["Unknown", "Unmatched or unsupported change requires inspection."]
    : [...semantic].some(critical)
      ? ["Critical", "Exported contract change reaches multiple resolved dependents."]
      : breaking.size
        ? ["High", "Signature change, deletion or rename requires compatibility review."]
        : rows.some((x) => x.priority === "High") || [...reach.values()].some((n) => n >= 5)
          ? ["High", "A resolved path reaches a public interface or at least five dependents."]
          : rows.some((x) => x.layer === "Runtime")
            ? ["Medium", "Resolved internal dependents found."]
            : !rows.length && partial
              ? ["Unknown", "Incomplete evidence cannot establish reach."]
              : ["Low", "No resolved semantic dependents found in this traversal."];
  return {
    seeds,
    rows,
    operations,
    warnings,
    partial,
    priority,
    reason,
    tests: [...new Set(rows.filter((row) => row.test).map((x) => nodes[x.node]!.at.path))],
  };
}
export function evidence(g: Graph, row: Finding) {
  return row.path.map((id) => {
    const e = g.edges[id]!;
    return {
      from: g.nodes[e.from]!.label,
      to: g.nodes[e.to]!.label,
      type: e.type,
      layer: e.layer,
      sites: e.sites.map(({ at, rule }) => ({ at, rule })),
    };
  });
}
