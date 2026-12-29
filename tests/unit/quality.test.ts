import { expect, test } from "vitest";
import { analyze } from "@/analysis/semantic/engine";
import { buildGraph } from "@/analysis/graph/build";
import { measure, defaults, findings } from "@/analysis/quality";
import { A, B } from "../fixtures/legacy/sample/repository";
function run(files: { id: string; path: string; code: string }[]) {
  const r = analyze({ repo: "q", snapshot: "s", manifest: "m", partial: false, files });
  r.graph = buildGraph(r);
  r.quality = measure(r);
  return r;
}
function project(...code: string[]) {
  return run(code.map((code, i) => ({ code, id: String(i), path: i + ".ts" })));
}
test("fixture hand counts, cycle membership and unused export", () => {
  for (const sample of [A, B]) {
    const r = run(sample.files);
    const complexity = (name: string) =>
      r.quality!.functions.find((f) => r.graph!.nodes[f.node]!.label === name)?.complexity;
    expect(complexity("calculatePortfolioValue")).toBe(2);
    expect(complexity("describePosition")).toBe(1);
    expect(r.quality!.fixed).toContainEqual(
      expect.objectContaining({
        rule: "Unused export",
        symbol: "unusedLabel",
        candidate: true,
      }),
    );
    expect(r.quality!.fixed.filter((x) => x.rule === "Cycle")).toHaveLength(2);
  }
});
test("independent functions, branch decisions and strict thresholds", () => {
  const r = project(`// hello
function outer(a:number,b:number){
 if(a && b){while(a){a--}}
 function inner(){try{switch(a){case 1:return a?1:2;default:return 0}}catch{return 0}}
 return b
 a++
}`);
  expect(r.quality!.functions).toMatchObject([
    { complexity: 3, nesting: 2, parameters: 2 },
    { complexity: 4, nesting: 2 },
  ]);
  expect(r.quality!.files[0]?.comments).toBe(1);
  expect(r.quality!.fixed.some((x) => x.rule === "Unreachable" && x.at.line === 6)).toBe(true);
  expect(
    findings(r, { ...defaults, Complexity: 3 }).filter((x) => x.rule === "Complexity"),
  ).toHaveLength(1);
  for (const n of [50, 51]) {
    const result = project("function f(){" + "\n".repeat(n - 1) + "}");
    expect(findings(result, defaults).some((x) => x.rule === "Function lines")).toBe(n > 50);
  }
});
test("40 exact tokens ignore comments, overlapping windows are not pairs", () => {
  const duplicates = (...code: string[]) =>
    project(...code).quality!.fixed.filter((x) => x.rule === "Duplicate");
  const block = "x++;".repeat(13);
  expect(duplicates(block, block)).toHaveLength(0);
  expect(duplicates(block + ";", "/*ok*/" + block + ";")).toHaveLength(1);
  expect(duplicates(block + ";" + block)).toHaveLength(0);
});
test("type edges do not couple modules, route conventions excluded", () => {
  const r = run([
    {
      path: "app/route.ts",
      id: "x",
      code: "import type {T} from './t'; export function GET(){return 1}",
    },
    { path: "app/t.ts", id: "y", code: "export type T=number" },
  ]);
  expect(r.quality!.files.map((f) => f.coupling)).toEqual([0, 0]);
  expect(r.quality!.fixed).toEqual([]);
});

test("runtime links, call cohesion and unused local evidence", () => {
  const r = project(
    "export function a(){return 1}; export function b(){return 2}",
    "import {a,b} from './0';function local(){a();b()} local();const spare=0",
  );
  expect(r.quality!.files.map((f) => [f.incoming, f.outgoing, f.coupling])).toEqual([
    [1, 0, 1],
    [0, 1, 1],
  ]);
  expect(r.quality!.files[1]).toMatchObject({ internal: 1, calls: 3 });
  expect(r.quality!.fixed.map((f) => f.symbol)).toEqual(["spare"]);
});
