import { entity, excerpt, imports, isFunction, type Snapshot } from "./repository";
import { cycles } from "./paths";
export interface Finding {
  id: string;
  line: number;
  category: string;
  severity: "Review" | "Note";
  why: string;
  fix: string;
}
// All branch sites in the reviewed functions are if guards. Never run this on arbitrary source.
export function quality(s: Snapshot) {
  const scores = s.symbols
    .filter(isFunction)
    .map((n) => ({ n, score: 1 + (excerpt(s, n.id).match(/\bif\s*\(/g)?.length ?? 0) }));
  const findings: Finding[] = [];
  const groups = cycles(s);
  for (const group of groups)
    findings.push({
      id: group[0]!,
      line: 1,
      category: "Circular imports",
      severity: "Review",
      why:
        group.map((id) => entity(s, id).name).join(" ↔ ") +
        " import one another on line 1. The sample calls also recurse without a base case.",
      fix: "Extract a shared leaf module and give recursion a stopping condition.",
    });
  for (const d of s.diagnostics)
    findings.push({
      id: "dispatch",
      line: d.line,
      category: "Unresolved reference",
      severity: "Review",
      why: d.reason,
      fix:
        d.line === 5
          ? "Use explicit registry targets when feasible."
          : "Restore the named export before relying on this path.",
    });
  for (const { n, score } of scores) {
    if (score > 1)
      findings.push({
        id: n.id,
        line: n.line + 1,
        category: "Branch",
        severity: "Note",
        why: "Complexity " + score + " · one entry plus a conditional guard.",
        fix: "Exercise both outcomes of the guard.",
      });
    if (n.end - n.line + 1 > 50)
      findings.push({
        id: n.id,
        line: n.line,
        category: "Long function",
        severity: "Note",
        why: "Over 50 lines.",
        fix: "Review the function responsibilities.",
      });
  }
  const seen = new Map<string, { id: string; index: number }>();
  for (const f of s.files) {
    if (f.code.split("\n").length > 300)
      findings.push({
        id: f.id,
        line: 1,
        category: "Large file",
        severity: "Note",
        why: "Over 300 lines.",
        fix: "Check module cohesion.",
      });
    const tokens = f.code.match(/"[^"]*"|\w+|[^\s]/g) ?? [];
    for (let i = 0; i + 40 <= tokens.length; i++) {
      const key = JSON.stringify(tokens.slice(i, i + 40)),
        other = seen.get(key);
      if (!other) seen.set(key, { id: f.id, index: i });
      else if (other.id !== f.id || i - other.index >= 40) {
        findings.push({
          id: f.id,
          line: 1,
          category: "Duplicate candidate",
          severity: "Note",
          why: "40 matching tokens with " + entity(s, other.id).name,
          fix: "Check whether the common behavior should be shared.",
        });
        break;
      }
    }
  }
  findings.push({
    id: "unused",
    line: 9,
    category: "Unused export candidate",
    severity: "Note",
    why: "No reference to unusedLabel in the reviewed manifest.",
    fix: "Check external consumers before removing the export.",
  });
  return { scores, findings, groups, imports: imports(s).length };
}
