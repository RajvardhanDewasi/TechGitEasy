import process from "node:process";
// Allowlist only module names, import locations and public export names.
import ts from "typescript";
import { readFileSync, writeFileSync } from "node:fs";
import { posix } from "node:path";
const modules = {
  inspect: ["src/features/workspace/inspect.tsx", "Repository inspector"],
  review: ["src/features/workspace/review.tsx", "Impact workspace"],
  job: ["src/analysis/impact/job.ts", "Impact job"],
  model: ["src/analysis/semantic/model.ts", "Semantic model"],
  modelTest: ["tests/unit/semantic.test.ts", "Test file"],
  trace: ["src/analysis/impact/trace.ts", "Impact analyzer"],
  build: ["src/analysis/graph/build.ts", "Graph construction"],
  network: ["src/analysis/graph/network.ts", "Dependency engine"],
  impactTest: ["tests/unit/impact.test.ts", "Test file"],
  graphTest: ["tests/unit/graph.test.ts", "Test file"],
};
// One curated path per wire in the responsive layout. Fail on missing evidence.
const paths = [
  "inspect-review",
  "review-job",
  "job-trace",
  "job-model",
  "modelTest-model",
  "trace-build",
  "trace-network",
  "impactTest-trace",
  "graphTest-network",
];
const nodes = {},
  edges = [];
for (const [id, [path, kind]] of Object.entries(modules)) {
  const file = ts.createSourceFile(
    path,
    readFileSync(path, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const imports = [];
  const collect = (n) => {
    if (ts.isImportDeclaration(n))
      imports.push([
        n,
        n.moduleSpecifier,
        n.importClause?.isTypeOnly ? "Type import" : "Import",
      ]);
    if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword)
      imports.push([n, n.arguments[0], "Lazy import"]);
    ts.forEachChild(n, collect);
  };
  collect(file);
  const info = [];
  for (const wire of paths.filter((k) => k.startsWith(id + "-"))) {
    const to = wire.split("-")[1],
      goal = modules[to][0].replace(/\.tsx?$/, "");
    const found = imports
      .sort((a, b) => Number(a[2] === "Type import") - Number(b[2] === "Type import"))
      .find(
        ([, p]) =>
          p &&
          ts.isStringLiteral(p) &&
          (p.text.startsWith("@/")
            ? "src/" + p.text.slice(2)
            : posix.join(posix.dirname(path), p.text)) === goal,
      );
    if (!found) throw Error("Missing dependency " + wire);
    const [node, , type] = found;
    const line = file.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    const reason = type + " · " + modules[to][0];
    edges.push({ from: id, to, line, type, reason });
    info.push("// L" + line + " · " + reason);
  }
  const exports = file.statements
    .filter(
      (n) =>
        ts.isFunctionDeclaration(n) &&
        n.name &&
        n.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
    )
    .map((n) => "export function " + n.name.text + "(…)")
    .filter((s) => /^export function [a-zA-Z]{1,25}\(…\)$/.test(s))
    .slice(0, 4);
  nodes[id] = {
    name: posix.basename(path),
    path,
    kind,
    code: [...info, ...exports].join("\n"),
  };
}
const data = JSON.stringify({ nodes, edges }, null, 2) + "\n";
const out = "src/components/landing/architecture.json";
if (process.argv.includes("--check")) {
  if (readFileSync(out, "utf8").replaceAll("\r", "") !== data)
    throw Error("Stale snapshot. Run npm run architecture");
} else writeFileSync(out, data);
