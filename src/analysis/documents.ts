import type { Project } from "@/ingestion/analyze";
import type { Result, Span } from "./semantic/model";
import type { Data } from "./impact/report";
import { trace, type Trace } from "./impact/trace";
import { recommend, warning, type Selection } from "./recommend";
import { defaults, findings } from "./quality";
import { diagram, diagrams, type Link } from "./doc-diagrams";
import { clean, field } from "./doc-text";

export const sections = [
  "Project overview",
  "Installation and setup",
  "Technology stack",
  "Directory structure",
  "Architecture",
  "Functions and classes",
  "API endpoints",
  "Database models",
  "Dependencies",
  "Developer onboarding",
  "Code quality",
  "Change impact",
  "Test recommendations",
];
export const templates: Record<string, number[]> = {
  "README.md": [0, 1, 2, 3, 4, 6, 9],
  ...Object.fromEntries(sections.slice(0, 10).map((name, i) => [name, [i]])),
  "Repository analysis report": [0, 2, 3, 4, 5, 6, 7],
  "Dependency analysis report": [4, 8],
  "Code quality report": [10],
  "Change impact report": [11],
  "Test recommendation report": [11, 12],
  "Consolidated technical report": sections.map((_, i) => i),
};
export type Input = {
  project: Project;
  r: Result;
  impact?: Data;
  node?: number;
  selection?: Selection;
};
type Part = { title: string; lines: string[]; sites: Span[]; total: number };
function count(n: number, label: string) {
  return n + " " + label + (n === 1 ? "" : "s");
}
export function generate({ project, r, impact, node, selection }: Input) {
  const { meta: m, files } = project,
    g = r.graph!;
  if (
    m.snapshot !== r.snapshot ||
    m.repo !== r.repo ||
    m.manifest !== r.manifest ||
    (impact && impact.head.completed !== r.completed)
  )
    throw Error("Snapshot mismatch");
  const parts: Part[] = sections.map((title) => ({ title, lines: [], sites: [], total: 0 }));
  function add(i: number, text: string, at?: Span) {
    const p = parts[i]!;
    p.total++;
    if (p.lines.length >= 120) return;
    const line = field(text) + (at ? " · " + field(at.path) + ":" + at.line : "");
    p.lines.push("- " + line);
    if (at && at.snapshot === r.snapshot && at.repo === r.repo) p.sites.push(at);
  }
  const name = field(m.origin.name);
  const header = clean(
    [
      "Repository · " + name,
      "Snapshot · " + field(r.snapshot),
      ...(r.manifest === r.snapshot ? [] : ["Manifest · " + field(r.manifest)]),
      "Engine · " + r.version + " · " + r.mode + " · " + r.status,
      "Scope · " +
        count(m.accepted, "accepted file") +
        " · " +
        r.files.length +
        " analyzed · " +
        m.skips.length +
        " skipped · " +
        count(g.nodes.length, "node") +
        " · " +
        count(g.edges.length, "link"),
      "Warnings · " +
        count(g.unresolved.length, "unresolved graph site") +
        " · " +
        count(r.diagnostics.length, "diagnostic") +
        ". Static evidence can miss dynamic behavior. Inferences require review.",
      ...m.warnings.slice(0, 4).map(field),
    ].join("\n\n"),
  );
  add(
    0,
    m.directories +
      (m.directories === 1 ? " directory · " : " directories · ") +
      count(m.lines, "source and test line") +
      " · " +
      count(m.bytes, "byte"),
  );
  add(
    0,
    count(r.symbols.length, "declaration") +
      " · " +
      count(r.routes.length, "route") +
      " · " +
      count(r.testFiles?.length ?? 0, "test file candidate"),
  );
  const lead = g.ranking[0];
  if (lead)
    add(
      0,
      "Start with the highest-ranked module in the runtime import graph",
      g.nodes[lead.node]!.at,
    );
  const stack = [...new Set(m.technologies.map((x) => x.name))];
  if (stack.length) add(0, "Detected technologies · " + stack.join(", "));
  for (const f of files) add(3, f.path + " · " + f.kind);
  const db: Link[] = [];
  for (const f of files) {
    if (f.name === "package.json") {
      try {
        const pkg: unknown = JSON.parse(f.code);
        if (!pkg || typeof pkg !== "object" || Array.isArray(pkg)) throw Error();
        const get = (key: string): unknown => Reflect.get(pkg, key);
        const manager = get("packageManager"),
          scripts = get("scripts"),
          engines = get("engines"),
          pkgName = get("name");
        const tool =
          typeof manager === "string"
            ? /^(npm|pnpm|yarn|bun)@[\w.+-]+$/.exec(manager)?.[1]
            : undefined;
        if (typeof pkgName === "string") add(0, "Package " + pkgName + " · " + f.path);
        if (
          engines &&
          typeof engines === "object" &&
          "node" in engines &&
          typeof engines.node === "string"
        )
          add(1, "Node.js requirement " + engines.node + " · " + f.path);
        add(
          1,
          "Review " +
            f.path +
            " and its lifecycle scripts before installing in a trusted checkout. " +
            (tool
              ? "Declared manager " +
                manager +
                ". In that package directory use " +
                tool +
                " install."
              : "Package manager unconfirmed. Consult the original setup instructions."),
        );
        if (scripts && typeof scripts === "object" && !Array.isArray(scripts))
          for (const [k, v] of Object.entries(scripts))
            if (/^[A-Za-z0-9][\w:.-]{0,79}$/.test(k) && typeof v === "string" && v.trim())
              add(1, (tool ? tool + " run " : "Declared script · ") + k + " · " + f.path);
      } catch {
        add(1, "Unable to read " + f.path);
      }
    }
    if (f.path.endsWith(".prisma")) {
      const lines = f.code
        .replace(/\/\*[\s\S]*?\*\//g, (v) => v.replace(/[^\n]/g, " "))
        .split("\n");
      const names = new Set(
        lines.map((x) => /^\s*model\s+(\w+)\s*\{/.exec(x)?.[1]).filter(Boolean),
      );
      let current = "";
      for (const [i, line] of lines.entries()) {
        if (/^\s*}/.test(line)) current = "";
        const start = /^\s*model\s+(\w+)\s*\{/.exec(line);
        if (start) {
          current = start[1]!;
          add(7, "Model " + current + " · " + f.path + ":" + (i + 1));
          continue;
        }
        const rel = /^\s*(\w+)\s+(\w+)(\[\]|\?)?(?:\s|$)/.exec(line);
        if (current && rel && names.has(rel[2])) {
          add(
            7,
            current +
              "." +
              rel[1] +
              " → " +
              rel[2] +
              (rel[3] ?? "") +
              " · " +
              f.path +
              ":" +
              (i + 1),
          );
          db.push({
            from: current,
            to: rel[2]!,
            relation: "FIELD " + rel[1],
            inferred: false,
            source: f.path,
            target: f.path,
          });
        }
      }
    }
  }
  for (const x of m.technologies)
    add(2, x.group + " · " + x.name + " " + x.version + " · " + x.method + " · " + x.path);
  for (const x of m.packages)
    add(8, x.name + " " + x.version + " · " + x.method + " · " + x.path);
  add(
    4,
    g.cycles.modules.length +
      " runtime import cycles · " +
      g.cycles.calls.length +
      " call cycles",
  );
  for (const item of g.ranking.slice(0, 8)) {
    const n = g.nodes[item.node]!;
    add(
      4,
      "Ranked module · " + n.incoming + " incoming and " + n.outgoing + " outgoing graph links",
      n.at,
    );
  }
  const callers = new Map<number, string[]>();
  for (const e of g.edges)
    if (e.type === "CALLS") {
      const names = callers.get(e.from) ?? [];
      if (names.length < 4) names.push(g.nodes[e.to]!.label);
      callers.set(e.from, names);
    }
  const byKey = new Map(g.nodes.map((n, i) => [n.key, i]));
  const symbols = new Map(r.symbols.map((s) => [s.id, s]));
  for (const s of r.symbols)
    if (s.metrics || s.kind === "Class") {
      const calls = callers.get(byKey.get(s.id) ?? -1);
      const params = s.parameters.map((x) => /^[\w$]+/.exec(x)?.[0] ?? "binding").join(", ");
      add(
        5,
        (s.exported ? "Exported " : "") +
          s.kind +
          " " +
          s.qualified +
          (s.metrics
            ? "(" +
              params +
              ") · " +
              count(s.lines, "line") +
              " · complexity " +
              s.metrics.complexity
            : "") +
          (s.roles.length ? " · " + s.roles.join(", ") : "") +
          (calls ? " · Calls include " + calls.join(", ") : ""),
        s.at,
      );
    }
  for (const route of r.routes)
    add(
      6,
      [
        route.framework,
        route.method,
        route.path?.split("?")[0] ?? "computed path",
        route.target
          ? (symbols.get(route.target)?.qualified ?? "unknown handler")
          : "unresolved handler",
      ].join(" · "),
      route.at,
    );
  for (const o of r.operations)
    add(7, "Inferred operation · " + o.model + "." + o.operation, o.at);
  const buckets: Link[][] = diagrams.map(() => []);
  buckets[4] = db;
  function link(result: Result, id: number): Link {
    const graph = result.graph!,
      e = graph.edges[id]!,
      a = graph.nodes[e.from]!,
      b = graph.nodes[e.to]!;
    return {
      from: a.label,
      to: b.label,
      source: a.at.path,
      target: b.at.path,
      relation: e.type + (e.layer === "type" ? " type only" : ""),
      inferred: e.layer === "inferred",
    };
  }
  for (const [id, e] of g.edges.entries()) {
    if (e.type === "DEFINES") continue;
    const l = link(r, id);
    const line = l.from + " " + e.type + " " + l.to + " · " + e.layer;
    if (e.type === "IMPORTS") {
      buckets[1]!.push(l);
      add(8, line, e.sites[0]!.at);
    }
    if (e.type === "CALLS") buckets[2]!.push(l);
    if (e.type === "HANDLED_BY" || e.type === "REQUESTS") {
      buckets[3]!.push(l);
      add(6, line, e.sites[0]!.at);
    }
    if (e.type === "READS_FROM" || e.type === "WRITES_TO") db.push(l);
    if (["HANDLED_BY", "REQUESTS", "READS_FROM", "WRITES_TO", "IMPORTS"].includes(e.type)) {
      buckets[0]!.push({ ...l, from: l.source, to: l.target });
      add(4, line, e.sites[0]!.at);
    }
  }
  add(
    9,
    "Review installation requirements and declared scripts before running anything in a trusted environment.",
  );
  for (const route of r.routes.slice(0, 3))
    add(9, "Trace the " + route.method + " handler and verify its callers", route.at);
  for (const item of g.ranking.slice(0, 3))
    add(9, "Inspect imports and consumers of this ranked module", g.nodes[item.node]!.at);
  for (const t of r.testFiles?.slice(0, 3) ?? [])
    add(9, "Review static test registrations in " + t.path);
  if (r.quality) {
    const rows = findings(r, defaults);
    add(
      10,
      count(rows.length, "finding") +
        " · default thresholds · " +
        count(r.quality.functions.length, "implementation") +
        (r.limited ? " · candidate scan limited" : ""),
    );
    for (const f of rows)
      add(
        10,
        [
          f.severity,
          f.candidate ? "Candidate" : "Measured",
          f.symbol,
          f.rule,
          f.value,
          f.threshold,
          f.why,
        ].join(" · "),
        f.at,
      );
  }
  function side(result: Result, t: Trace, old: boolean) {
    const graph = result.graph!,
      tag = old ? "Historical base" : "Head";
    add(11, tag + " · " + result.snapshot);
    add(11, t.priority + " review · " + t.reason);
    for (const w of t.warnings) add(11, w);
    for (const i of t.seeds.slice(0, 10))
      add(11, tag + " seed · " + graph.nodes[i]!.label, graph.nodes[i]!.at);
    const distinct = new Set<number>();
    for (const row of t.rows) {
      const path = row.path.map((id) => graph.nodes[graph.edges[id]!.from]!.label);
      add(
        11,
        [
          tag,
          row.priority,
          row.layer,
          graph.nodes[row.seed]!.label + " ← " + path.join(" ← "),
          row.reason,
        ].join(" · "),
        graph.edges[row.path.at(-1)!]!.sites[0]!.at,
      );
      for (const id of row.path) distinct.add(id);
    }
    for (const id of distinct) {
      const l = link(result, id);
      buckets[5]!.push({ ...l, relation: tag + " " + l.relation });
    }
    const tests =
      !old && selection?.snapshot === result.snapshot ? selection : recommend(result, t);
    add(
      12,
      tag +
        " · " +
        (tests.coverage?.label ?? "Static evidence only") +
        " · " +
        count(tests.rows.filter((x) => x.tier < 4).length, "recommended file"),
    );
    for (const x of tests.rows)
      add(
        12,
        [
          tag,
          x.priority,
          x.path,
          x.reason,
          x.covered ? x.covered.path + ":" + x.covered.start + "–" + x.covered.end : "",
          x.steps.map((s) => s.reason).join(" ← "),
        ]
          .filter(Boolean)
          .join(" · "),
        x.steps[0]?.at,
      );
  }
  add(12, warning);
  if (impact) {
    add(
      11,
      "Impact trace depth " +
        impact.options.depth +
        " · " +
        impact.report.changes.length +
        " comparison records",
    );
    if (impact.base) {
      add(11, "Comparison base · " + impact.base.snapshot + " · " + impact.base.status);
      const changes =
        impact.options.change < 0
          ? impact.report.changes
          : impact.report.changes.slice(impact.options.change, impact.options.change + 1);
      for (const change of changes.slice(0, 20))
        add(
          11,
          [change.kind, change.name, change.detail, change.ambiguous ? "Ambiguous mapping" : ""]
            .filter(Boolean)
            .join(" · "),
        );
      if (changes.length > 20) add(11, "Showing the first 20 changes of " + changes.length);
    }
    side(r, impact.report.after, false);
    if (impact.base && impact.report.before) side(impact.base, impact.report.before, true);
  } else if (node !== undefined && g.nodes[node]) {
    add(11, "Hypothetical edit · depth 6");
    side(r, trace(r, { node, depth: 6, change: -1 }), false);
  } else {
    add(11, "Choose a component or open a comparison from Impact Analyzer to generate paths.");
    for (const f of r.testFiles ?? [])
      add(12, f.path + " · " + count(f.definitions.length, "static registration"));
  }
  for (const p of parts) {
    if (!p.total) p.lines.push("No supported evidence in this snapshot.");
    if (p.total > p.lines.length)
      p.lines.push("Showing " + p.lines.length + " of " + p.total + " records.");
  }
  return {
    name,
    header,
    parts,
    charts: diagrams.map((title, i) => diagram(title, buckets[i]!)),
  };
}
export type Book = ReturnType<typeof generate>;
export function compose(book: Book, title: string, order: number[]) {
  return clean(
    [
      "# " + (title === "README.md" ? book.name : title),
      book.header,
      ...order.map(
        (i) => "## " + book.parts[i]!.title + "\n\n" + book.parts[i]!.lines.join("\n"),
      ),
    ].join("\n\n"),
  );
}
