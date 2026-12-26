import type { Finding, Limits, Quality } from "./quality";
import type { Span } from "./semantic/model";
export const rules =
  "Complexity starts at 1. Add one per if, loop, non-default case, catch and ternary. Nested functions restart. Nesting counts these controls with switch replacing cases. Lines include blanks. Density counts lines with comments. Coupling counts distinct runtime import neighbours excluding self. Cohesion proxy is internal / resolved runtime call edges. Candidates may miss framework or dynamic use. Review before editing.";
export type Report = {
  repo: string;
  snapshot: string;
  version: string;
  status: string;
  limits: Limits;
  findings: Finding[];
  files: (Quality["files"][number] & { path: string })[];
  functions: (Quality["functions"][number] & { symbol: string; at: Span })[];
};
export function markdown(data: Report) {
  const site = (s: Span) => s.path + ":" + s.line + ":" + s.column;
  // Indented Markdown code blocks keep untrusted paths and identifiers inert.
  const block = (v: string) => "    " + v.replace(/\p{Cc}/gu, " ");
  return [
    "# Code quality",
    "",
    rules,
    "",
    block([data.repo, data.snapshot, data.version, data.status].join(" · ")),
    block(JSON.stringify(data.limits)),
    "",
    "## Findings",
    "",
    ...data.findings.map((f) =>
      block(
        [
          site(f.at),
          f.symbol,
          f.severity,
          f.candidate ? "Candidate" : "Measured",
          f.rule,
          f.value,
          f.threshold,
          f.why,
          f.match ? site(f.match) : "",
        ].join(" · "),
      ),
    ),
    "",
    "## Files",
    "",
    ...data.files.map((f) => block(JSON.stringify(f))),
    "",
    "## Functions",
    "",
    ...data.functions.map(({ at, ...f }) => block(site(at) + " " + JSON.stringify(f))),
  ].join("\n");
}
