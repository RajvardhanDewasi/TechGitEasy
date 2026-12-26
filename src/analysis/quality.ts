import type { Result, Span } from "./semantic/model";
export const defaults = {
  Complexity: 10,
  "Function lines": 50,
  Nesting: 4,
  Parameters: 5,
  "File lines": 500,
  Coupling: 12,
};
export type Limits = typeof defaults;
const advice = {
  Complexity:
    "Branches increase the number of paths. Extract decisions and test boundary cases.",
  "Function lines": "The body spans many lines. Separate independent steps.",
  Nesting: "Control structures are deeply nested. Consider guard clauses.",
  Parameters: "Many inputs complicate calls. Group related data.",
  "File lines": "Review whether independent responsibilities can move to separate modules.",
  Coupling: "Many distinct runtime neighbours. Check the module boundary before splitting it.",
  Cycle: "Runtime import cycle. Extract shared definitions to remove a back edge.",
  Duplicate:
    "Matching non-overlapping tokens. Compare intent before sharing an implementation.",
  Unreachable: "Statement follows an unconditional exit in this list. Verify control flow.",
  "Unused export": "No resolved consumer. Check public and framework callers before removal.",
  "Unused declaration": "No resolved reference. Check indirect uses and initializer effects.",
};
type Rule = keyof typeof advice;
export type Finding = {
  rule: Rule;
  at: Span;
  node: number;
  symbol: string;
  value: number;
  threshold: string;
  severity: "High" | "Medium" | "Low";
  candidate: boolean;
  why: string;
  match?: Span;
};
export type Quality = {
  files: {
    node: number;
    lines: number;
    bytes: number;
    comments: number;
    incoming: number;
    outgoing: number;
    coupling: number;
    internal: number;
    calls: number;
  }[];
  functions: {
    node: number;
    lines: number;
    parameters: number;
    nesting: number;
    complexity: number;
  }[];
  fixed: Finding[];
};
export function measure(r: Result): Quality {
  const g = r.graph!;
  const index = new Map(g.nodes.map((n, i) => [n.key, i]));
  const modules = new Map(r.files.map((f) => [f.id, index.get("file:" + f.id)!]));
  const sets = () => new Map([...modules.values()].map((i) => [i, new Set<number>()]));
  const ins = sets(),
    outs = sets();
  const files = r.files.map((f) => ({
    node: modules.get(f.id)!,
    ...f.size!,
    incoming: 0,
    outgoing: 0,
    coupling: 0,
    internal: 0,
    calls: 0,
  }));
  const byFile = new Map(files.map((f) => [f.node, f]));
  const fixed: Finding[] = [],
    functions: Quality["functions"] = [];
  function add(
    rule: Rule,
    node: number,
    value: number,
    threshold: string,
    at = g.nodes[node]!.at,
    match?: Span,
  ) {
    fixed.push({
      rule,
      node,
      at,
      match,
      value,
      threshold,
      symbol: g.nodes[node]!.label,
      why: advice[rule],
      candidate: rule !== "Cycle",
      severity: rule === "Cycle" ? "High" : rule.startsWith("Unused") ? "Low" : "Medium",
    });
  }
  for (const e of g.edges) {
    if (e.layer !== "runtime") continue;
    if (e.type === "IMPORTS" && e.from !== e.to) {
      ins.get(e.to)!.add(e.from);
      outs.get(e.from)!.add(e.to);
    }
    if (e.type === "CALLS") {
      const source = g.nodes[e.from]!.at.file;
      const f = byFile.get(modules.get(source)!)!;
      f.calls++;
      if (source === g.nodes[e.to]!.at.file) f.internal++;
    }
  }
  for (const f of files) {
    const i = ins.get(f.node)!,
      o = outs.get(f.node)!;
    f.incoming = i.size;
    f.outgoing = o.size;
    f.coupling = new Set([...i, ...o]).size;
  }
  const edges = new Map<number, typeof g.edges>();
  for (const e of g.edges)
    if (e.type === "IMPORTS" && e.layer === "runtime") {
      const list = edges.get(e.from) ?? [];
      list.push(e);
      edges.set(e.from, list);
    }
  for (const group of g.cycles.modules) {
    const members = new Set(group);
    for (const node of group) {
      const edge = edges
        .get(node)
        ?.find((e) => e.type === "IMPORTS" && e.layer === "runtime" && members.has(e.to));
      add("Cycle", node, group.length, "≥ 1 cyclic module", edge?.sites[0]?.at);
    }
  }
  for (const item of r.observations ?? []) {
    const node = index.get(item.owner ?? "") ?? modules.get(item.at.file)!;
    if (item.match) add("Duplicate", node, 40, "≥ 40 tokens", item.at, item.match);
    else add("Unreachable", node, 1, "> 0 exits", item.at);
  }
  const used = new Set([...r.refs, ...r.calls, ...r.imports, ...r.routes].map((x) => x.target));
  for (const s of r.symbols) {
    const node = index.get(s.id)!;
    if (s.metrics)
      functions.push({ node, ...s.metrics, lines: s.lines, parameters: s.parameters.length });
    if (
      r.mode !== "semantic" ||
      used.has(s.id) ||
      s.anonymous ||
      s.default ||
      s.roles.length ||
      s.modifiers.includes("declare") ||
      /\.d\.[cm]?ts$/.test(s.at.path) ||
      !["Class", "Function", "Arrow", "Variable", "Constant"].includes(s.kind)
    )
      continue;
    if (
      s.exported &&
      (/(^|\/)(page|layout|route|middleware|loading|error|not-found|template|default)\.[jt]sx?$/.test(
        s.at.path,
      ) ||
        /(^|\/)pages\//.test(s.at.path))
    )
      continue;
    add(
      s.exported ? "Unused export" : "Unused declaration",
      node,
      0,
      "< 1 reference",
      s.nameAt ?? s.at,
    );
  }
  return { files, functions, fixed };
}
export function findings(r: Result, limits: Limits) {
  const q = r.quality!,
    rows = [...q.fixed];
  function check(rule: keyof Limits, node: number, value: number) {
    if (value <= limits[rule]) return;
    const n = r.graph!.nodes[node]!;
    rows.push({
      rule,
      node,
      value,
      at: n.at,
      symbol: n.label,
      threshold: "> " + limits[rule],
      why: advice[rule],
      candidate: false,
      severity: rule === "Complexity" || rule === "Nesting" ? "High" : "Medium",
    });
  }
  for (const f of q.files) {
    check("File lines", f.node, f.lines);
    check("Coupling", f.node, f.coupling);
  }
  for (const f of q.functions) {
    check("Complexity", f.node, f.complexity);
    check("Function lines", f.node, f.lines);
    check("Nesting", f.node, f.nesting);
    check("Parameters", f.node, f.parameters);
  }
  return rows;
}
