import type { Project } from "@/ingestion/analyze";
import type { Pull } from "@/ingestion/revisions";
import type { Result } from "./semantic/model";
import { input } from "./semantic/model";
import { analyze } from "./semantic/engine";
import { buildGraph } from "./graph/build";
import { measure, findings, defaults } from "./quality";
import { compare } from "./impact/compare";
import { trace } from "./impact/trace";
import { recommend } from "./recommend";
import { clean, field } from "./doc-text";
import { documentData, markdown, type Data } from "./impact/report";

export type Version = { project: Project; r: Result };
export type Pair = { base: Version; head: Version; data: Data; pr: Pull; summary: string };
export function build(
  project: Project,
  reuse?: import("./semantic/incremental").Reuse,
): Version {
  const r = analyze(input(project.meta, project.files), "semantic", undefined, reuse);
  r.graph = buildGraph(r);
  r.quality = measure(r);
  return { project, r };
}
export function reviewPull(pr: Pull, base: Version, head: Version): Pair {
  const start = performance.now();
  const pack = ({ project, r }: Version) => ({ r, files: project.files });
  const matches = (v: Version, path: string, sha: string) => {
    const origin = v.project.meta.origin;
    return (
      origin.source === "GitHub" &&
      origin.commit === sha &&
      v.r.snapshot === v.project.meta.snapshot &&
      (origin.owner + "/" + origin.name).toLowerCase() === path.toLowerCase()
    );
  };
  if (!matches(base, pr.base, pr.merge) || !matches(head, pr.fork, pr.head))
    throw Error("Revision mismatch");
  // The validated PR joins two repository namespaces only during structural matching.
  // Both real identities remain on all source spans and evidence records.
  const changes =
      pr.merge === pr.head
        ? []
        : compare(pack(base), { ...pack(head), r: { ...head.r, repo: base.r.repo } }),
    options = { depth: 8, node: -1, change: -1 };
  const before = trace(base.r, options, changes, true),
    after = trace(head.r, options, changes);
  const data = {
    head: head.r,
    base: base.r,
    options,
    report: { changes, before, after, duration: performance.now() - start },
  };
  const paths = new Set(pr.files.map((x) => x.filename));
  const quality = findings(head.r, defaults).filter((x) => paths.has(x.at.path));
  const tests = recommend(head.r, after);
  const missing = pr.files.filter(
    (f) =>
      !changes.some(
        (c) => c.scope === "File" && (c.after === f.filename || c.before === f.filename),
      ),
  );
  const warnings = [
    pr.incomplete ? "Incomplete GitHub file list." : "",
    missing.length ? missing.length + " reported files without a local file change." : "",
    base.r.partial || head.r.partial
      ? "Partial retrieval. Missing files can resemble deletions."
      : "",
  ].filter(Boolean);
  if (base.r.partial || head.r.partial) throw Error("Incomplete snapshot");
  const summary = clean(
    [
      "# " + pr.base + " PR " + pr.number + " · " + field(pr.title),
      pr.state + " · " + pr.total + " changed files",
      "Base tip " + pr.baseTip,
      "Merge base " + pr.merge,
      "Head " + pr.head,
      "Scope · supported local files only. Review excluded files on GitHub.",
      ...warnings,
      "## GitHub changes",
      ...pr.files.map(
        (x) =>
          "- " + field(x.filename) + " · " + x.status + " +" + x.additions + " -" + x.deletions,
      ),
      "## Quality on changed files · " + quality.length,
      ...quality.map(
        (x) =>
          "- " +
          x.severity +
          " · " +
          x.rule +
          " · " +
          x.at.path +
          ":" +
          x.at.line +
          " · " +
          x.value +
          " " +
          x.threshold,
      ),
      "## Regression recommendations",
      "Run the full suite. No tests were executed.",
      ...tests.rows.map((x) => "- " + x.priority + " · " + x.path + " · " + x.reason),
      "## Affected API nodes",
      ...[base.r, head.r].flatMap((r, i) => {
        const t = i ? after : before;
        return [...new Set([...t.seeds, ...t.rows.map((x) => x.node)])]
          .filter((n) => r.graph!.nodes[n]!.kind === "API")
          .map((n) => "- " + (i ? "Head" : "Base") + " · " + r.graph!.nodes[n]!.label);
      }),
      markdown(documentData(data)),
    ].join("\n"),
  );
  return { pr, base, head, data, summary };
}
