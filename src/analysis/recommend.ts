import type { Result, Span } from "./semantic/model";
import type { Trace } from "./impact/trace";
import type { Coverage, Range } from "./coverage";
export const priorities = ["High", "Medium", "Low", "Unknown"];
export const warning =
  "Recommendations only. No tests executed. Run the full suite for verification. Missing evidence never establishes that a test is safe to skip.";
type Step = { at: Span; reason: string };
type Choice = {
  path: string;
  priority: string;
  reason: string;
  tier: number;
  steps: Step[];
  distance: number;
  covered?: Range;
  baseline: boolean;
  active: boolean;
};
export function recommend(r: Result, t: Trace, cov?: Coverage) {
  const g = r.graph!,
    files = r.testFiles ?? [];
  const modules = new Map<string, number>(),
    keys = new Map<string, number>();
  g.nodes.forEach((n, i) => {
    keys.set(n.key, i);
    if (n.key.startsWith("file:")) modules.set(n.at.path, i);
  });
  const targets = new Set(t.seeds.map((i) => g.nodes[i]!.key));
  const relevant = new Map<string, [number, number][]>();
  for (const i of t.seeds) {
    const n = g.nodes[i]!;
    if (n.key.startsWith("file:")) continue;
    const ranges = relevant.get(n.at.path) ?? [];
    ranges.push([n.at.line, n.at.endLine]);
    relevant.set(n.at.path, ranges);
  }
  for (const ranges of relevant.values()) {
    ranges.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < ranges.length; i++)
      ranges[i]![1] = Math.max(ranges[i]![1], ranges[i - 1]![1]);
  }
  const covered = new Map<string, Range>();
  for (const range of cov?.records ?? []) {
    if (!range.test) continue;
    const list = relevant.get(range.path);
    if (!list) continue;
    let lo = 0,
      hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (list[mid]![0] <= range.end) lo = mid + 1;
      else hi = mid;
    }
    if (lo && list[lo - 1]![1] >= range.start) covered.set(range.test, range);
  }
  const choices = new Map<string, Choice>(),
    callbacks = new Map<string, Set<string>>();
  const inventories = files.map((f) => {
    const defs = f.definitions.filter(
      (x) => x.confirmed && !x.disabled && x.kind !== "describe",
    );
    for (const d of defs) {
      const paths = callbacks.get(d.callback!) ?? new Set<string>();
      paths.add(f.path);
      callbacks.set(d.callback!, paths);
    }
    const at = g.nodes[modules.get(f.path)!]!.at;
    choices.set(f.path, {
      path: f.path,
      active: !!defs.length,
      baseline: false,
      priority: "Unknown",
      tier: 4,
      reason: defs.length ? "No supported path" : "Candidate only · no active static case",
      steps: [],
      distance: 0,
    });
    return { ...f, at, links: [] as Step[] };
  });
  const inventory = new Map(inventories.map((x) => [x.path, x]));
  function offer(path: string, tier: number, reason: string, steps: Step[]) {
    const item = choices.get(path);
    if (!item) return;
    if (reason === "File import") item.baseline = true;
    if (!item.active) {
      if (!item.steps.length) item.steps = steps;
      return;
    }
    if (item.tier < tier || (item.tier === tier && item.distance <= steps.length)) return;
    Object.assign(item, {
      tier,
      reason,
      steps,
      distance: steps.length,
      priority: tier === 1 ? "High" : tier === 2 ? "Medium" : "Low",
    });
  }
  for (const row of t.rows) {
    if (row.layer === "Type only" || row.layer === "Type import") continue;
    const n = g.nodes[row.node]!;
    const linked = callbacks.get(n.key);
    if (!linked && !choices.has(n.at.path)) continue;
    const steps = row.path.map((id) => {
      const e = g.edges[id]!;
      return {
        at: e.sites[0]!.at,
        reason:
          g.nodes[e.from]!.label + " " + e.type + " " + g.nodes[e.to]!.label + " · " + e.layer,
      };
    });
    if (linked && row.layer === "Runtime") {
      for (const path of linked)
        offer(
          path,
          steps.length === 1 ? 1 : 2,
          steps.length === 1 ? "Direct callback" : "Indirect callback",
          steps,
        );
    } else
      offer(
        n.at.path,
        3,
        row.layer === "Runtime" ? "File-local reference outside confirmed callback" : row.layer,
        steps,
      );
  }
  for (const b of r.imports)
    if (b.path && !b.typeOnly)
      inventory.get(b.at.path)?.links.push({ at: b.at, reason: "Imports " + b.path });
  for (const ref of r.refs) {
    if (
      !ref.target ||
      ref.typeOnly ||
      ["Import", "Export", "Type", "Test callback"].includes(ref.kind)
    )
      continue;
    const n = g.nodes[keys.get(ref.target) ?? -1];
    if (!n) continue;
    const step = { at: ref.at, reason: "Resolved " + ref.kind + " · " + n.label };
    inventory.get(ref.at.path)?.links.push(step);
    if (targets.has(ref.target) && ref.owner)
      for (const path of callbacks.get(ref.owner) ?? [])
        offer(path, 1, "Direct reference", [step]);
  }
  for (const [path, item] of choices) {
    const hit = covered.get(path);
    if (hit && item.active) {
      if (item.tier >= 3) {
        item.steps = [];
        item.distance = 0;
      }
      item.covered = hit;
      item.priority = "High";
      item.tier = 0;
      item.reason = "Matching per-test range";
    }
  }
  const rows = [...choices.values()].sort(
    (a, b) =>
      a.tier - b.tier ||
      (a.distance || Infinity) - (b.distance || Infinity) ||
      (a.path < b.path ? -1 : a.path > b.path ? 1 : 0),
  );
  const adj = new Map<number, number[]>();
  for (const e of g.edges)
    if (e.type === "IMPORTS" && e.layer === "runtime") {
      const list = adj.get(e.from) ?? [];
      list.push(e.to);
      adj.set(e.from, list);
    }
  const reached = new Set(rows.filter((x) => x.active).map((x) => modules.get(x.path)!));
  for (const i of reached) for (const j of adj.get(i) ?? []) reached.add(j);
  for (const range of cov?.records ?? []) if (range.test) reached.add(modules.get(range.path)!);
  const gaps = [...modules.values()]
    .filter((i) => !reached.has(i) && g.nodes[i]!.kind !== "Test")
    .map((i) => g.nodes[i]!.at);
  return {
    repo: r.repo,
    snapshot: r.snapshot,
    manifest: r.manifest,
    version: r.version,
    warnings: [warning, ...t.warnings],
    seeds: t.seeds.map((i) => {
      const n = g.nodes[i]!;
      return n.label + " · " + n.at.path + ":" + n.at.line;
    }),
    rows,
    inventories,
    gaps,
    coverage: cov,
  };
}
export type Selection = ReturnType<typeof recommend>;
export function checklist(data: Selection, historical: boolean) {
  const clean = (v: string) =>
    v.replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/[^\p{L}\p{N} ]/gu, (c) => "\\" + c);
  const title = historical ? "Historical evidence only" : "Regression checklist";
  return [
    "# " + title,
    "",
    clean(data.repo + " · " + data.snapshot + " · " + data.manifest + " · " + data.version),
    clean(data.seeds.join(", ")),
    ...data.warnings.map(clean),
    clean(data.coverage?.label ?? "No coverage"),
    "",
    ...data.rows.map(
      (x) =>
        "- " +
        (!historical && x.active && x.tier < 4 ? "[ ] " : "") +
        clean(
          [
            x.priority,
            x.path,
            x.reason,
            x.covered && x.covered.path + ":" + x.covered.start + "–" + x.covered.end,
            ...x.steps.map((s) => s.reason + " " + s.at.path + ":" + s.at.line),
          ]
            .filter(Boolean)
            .join(" · "),
        ),
    ),
    "",
    ...(historical ? [] : ["- [ ] Run the full regression suite"]),
  ].join("\n");
}
