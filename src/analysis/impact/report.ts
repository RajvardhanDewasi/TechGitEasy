import type { Result } from "../semantic/model";
import type { Report } from "./job";
import { evidence, type Settings, type Trace } from "./trace";
export const caution =
  "Potential impact only. Static links do not prove runtime failure or executed coverage. Unlisted code may be affected. Verify with tests.";
export type Data = { head: Result; base?: Result; report: Report; options: Settings };
export function documentData({ head, base, options, report }: Data) {
  function side(label: string, r: Result, t: Trace) {
    const g = r.graph!;
    const where = (i: number) => {
      const { label, kind, at } = g.nodes[i]!;
      return { label, kind, at };
    };
    return {
      label,
      repo: r.repo,
      snapshot: r.snapshot,
      manifest: r.manifest,
      engine: r.version,
      graph: g.version,
      status: r.status,
      completed: r.completed,
      mode: r.mode,
      priority: t.priority,
      reason: t.reason,
      warnings: t.warnings,
      partial: t.partial,
      seeds: t.seeds.map(where),
      testCandidates: t.tests,
      unresolved: g.unresolved.map(({ at, rule }) => ({ at, rule })),
      operations: t.operations.map((i) => ({
        type: g.edges[i]!.type,
        owner: where(g.edges[i]!.from),
        model: where(g.edges[i]!.to),
        sites: g.edges[i]!.sites.map((s) => s.at),
      })),
      findings: t.rows.map((row) => ({
        component: where(row.node),
        seed: where(row.seed),
        distance: row.path.length,
        priority: row.priority,
        reason: row.reason,
        layer: row.layer,
        testCandidate: row.test,
        react: row.component,
        path: evidence(g, row),
      })),
    };
  }
  const sides = [side("Head", head, report.after)];
  if (base && report.before) sides.unshift(side("Base", base, report.before));
  return {
    title: "TechGitEasy change impact",
    caution,
    options,
    durationMs: report.duration,
    changes: report.changes,
    sides,
  };
}
export function markdown(data: ReturnType<typeof documentData>) {
  const lines = [
    "# " + data.title,
    "",
    caution,
    "",
    "Depth " + data.options.depth + " · " + data.durationMs.toFixed(2) + " ms",
    "",
  ];
  // All imported strings live in indented literal blocks. Prevent embedded line breaks from ending a block.
  function literal(...parts: (string | number | undefined)[]) {
    lines.push("    " + parts.join(" ").replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " "));
  }
  if (data.changes.length) {
    lines.push("## Changes", "");
    data.changes.forEach((c, i) =>
      literal(
        data.options.change === i ? "Selected" : "",
        c.scope,
        c.kind,
        c.name,
        c.before,
        "→",
        c.after,
        c.detail,
        c.ambiguous ? "Ambiguous" : "",
      ),
    );
  }
  for (const s of data.sides) {
    lines.push("", "## " + s.label, "");
    literal(
      s.repo,
      s.snapshot,
      s.mode,
      s.status,
      "Manifest",
      s.manifest,
      "Engine",
      s.engine,
      s.graph,
    );
    literal(s.priority, s.reason);
    for (const w of s.warnings) literal("Warning", w);
    for (const n of s.seeds) literal("Seed", n.label, n.at.path, n.at.line);
    for (const f of s.findings) {
      literal(
        f.component.label,
        f.component.at.path,
        f.component.at.line,
        f.priority,
        f.reason,
        f.layer,
        "Distance",
        f.distance,
        f.testCandidate ? "Test candidate" : "",
      );
      for (const e of f.path)
        for (const site of e.sites)
          literal(
            "  ",
            e.from,
            e.type,
            e.to,
            e.layer,
            site.at.path,
            site.at.line,
            site.at.column,
            site.rule,
          );
    }
    for (const o of s.operations)
      for (const at of o.sites)
        literal("Inferred operation", o.owner.label, o.type, o.model.label, at.path, at.line);
    for (const u of s.unresolved) literal("Unresolved", u.at.path, u.at.line, u.rule);
  }
  return lines.join("\n") + "\n";
}
