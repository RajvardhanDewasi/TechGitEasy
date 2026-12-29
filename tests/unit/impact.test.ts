import { test, expect } from "vitest";
import { analyze } from "@/analysis/semantic/engine";
import { A, B } from "../fixtures/legacy/sample/repository";
import { buildGraph } from "@/analysis/graph/build";
import { trace } from "@/analysis/impact/trace";
import { compare } from "@/analysis/impact/compare";
function run(files: { path: string; code: string; id: string }[], snapshot: string) {
  const r = analyze({
    files,
    repo: "controlled",
    partial: false,
    manifest: snapshot,
    snapshot,
  });
  r.graph = buildGraph(r);
  return { r, files: files.map((f) => ({ ...f, hash: f.code })) };
}
const a = run(A.files, "A"),
  b = run(B.files, "B");
const express = (f: typeof A) =>
  run(
    f.files.map((x) =>
      x.id === "f-route"
        ? {
            ...x,
            code: x.code.replace(
              "\n\n\n",
              "\nimport express from 'express'\nconst app=express()\n",
            ),
          }
        : x,
    ),
    f.revision + "-express",
  );
const explicitA = express(A),
  explicitB = express(B);
const settings = { node: 0, change: -1, depth: 12 };
test("hand labeled semantic distances and layers including old-only fee, rounding, unrelated siblings and cycle", () => {
  const common = [
    "getSummary:1",
    "checkValue:1",
    "portfolioController:2",
    "checkSummary:2",
    "GET /portfolio:3",
    "PortfolioCard:4*",
  ];
  const cases: [typeof a, string, string[]][] = [
    [a, "calculatePortfolioValue", common],
    [b, "calculatePortfolioValue", common],
    [a, "legacyFee", common.map((x) => x.replace("checkValue", "checkFee"))],
    [
      b,
      "roundCents",
      [
        "calculatePortfolioValue:1",
        "getSummary:2",
        "checkValue:2",
        "portfolioController:3",
        "checkSummary:3",
        "GET /portfolio:4",
        "PortfolioCard:5*",
      ],
    ],
    [a, "left", ["right:1"]],
    [a, "checkFee", []],
    [
      a,
      "getSummary",
      ["portfolioController:1", "checkSummary:1", "GET /portfolio:2", "PortfolioCard:3*"],
    ],
  ];
  for (const explicit of [false, true]) {
    let tp = 0,
      fp = 0,
      fn = 0;
    const times: number[] = [];
    for (const [f, name, expected] of cases) {
      const { r } = explicit ? (f === a ? explicitA : explicitB) : f;
      const g = r.graph!,
        node = g.nodes.findIndex((n) => n.label === name);
      const start = performance.now();
      const t = trace(r, { ...settings, node });
      times.push(performance.now() - start);
      const actual = t.rows
        .filter((x) => x.layer === "Runtime" || x.layer === "Inferred")
        .map(
          (x) =>
            g.nodes[x.node]!.label + ":" + x.path.length + (x.layer === "Inferred" ? "*" : ""),
        );
      tp += expected.filter((x) => actual.includes(x)).length;
      fp += actual.filter((x) => !expected.includes(x)).length;
      fn += expected.filter((x) => !actual.includes(x)).length;
      if (explicit) expect.soft(actual.sort(), name).toEqual([...expected].sort());
      if (name === "calculatePortfolioValue" && r === a.r) {
        expect(t.rows.filter((x) => x.layer === "File import")).toHaveLength(7);
        const short = trace(r, { ...settings, node, depth: 1 });
        expect(short.warnings.join(" ")).toContain("Depth");
        expect(short.rows.every((row) => row.path.length === 1)).toBe(true);
      }
    }
    console.log("Impact evaluation", {
      explicit,
      tp,
      fp,
      fn,
      precision: tp / (tp + fp),
      recall: tp / (tp + fn),
      f1: (2 * tp) / (2 * tp + fp + fn),
      times,
    });
    expect(fp).toBe(0);
    expect(fn).toBe(explicit ? 0 : 10);
  }
});
test("actual A/B changes preserve old and new edges", () => {
  const changes = compare(a, b);
  console.log(changes.map((x) => [x.name, x.kind, x.detail]));
  const fee = changes.find((x) => x.name === "legacyFee")!;
  expect(fee.kind).toBe("Deleted");
  expect(changes.find((x) => x.name === "roundCents")?.kind).toBe("Added");
  expect(changes.find((x) => x.name === "calculatePortfolioValue")?.detail).toBe(
    "Implementation",
  );
  const old = trace(a.r, settings, [fee], true);
  expect(
    old.rows.some((x) => x.path.some((i) => a.r.graph!.edges[i]!.sites[0]!.at.line === 8)),
  ).toBe(true);
  expect(trace(b.r, settings, [fee]).rows).toHaveLength(0);
  expect(() => compare(a, a)).toThrow();
});
function sample(files: Record<string, string>, s: string) {
  return run(
    Object.entries(files).map(([path, code]) => ({ path, id: path, code })),
    s,
  );
}
test("signature, implementation, module, comment, rename, ambiguity and duplicate names", () => {
  const left = sample(
    {
      "x.ts":
        "export function f(a:number){return a}\nfunction old(){return 3}\nfunction doc(){/*1*/return 1}",
      "y.ts": "export function f(){return 2}",
      "m.ts": "foo()",
      "a.ts": "// same",
      "b.ts": "// same",
      "orig.ts": "export function moved(){}",
    },
    "old",
  );
  const right = sample(
    {
      "x.ts":
        "export function f(a:string){return a}\nfunction newer(){return 3}\nfunction doc(){/*2*/return 1}",
      "y.ts": "export function f(){return 2}",
      "m.ts": "bar()",
      "c.ts": "// same",
      "new.ts": "export function moved(){}",
    },
    "new",
  );
  const changes = compare(left, right);
  expect(changes.filter((x) => x.name === "f").map((x) => x.detail)).toEqual(["Signature"]);
  expect(changes.find((x) => x.old && x.name === "old → newer")?.kind).toBe("Renamed");
  expect(changes.find((x) => x.name === "doc")?.detail).toBe("Comment only");
  expect(changes.find((x) => x.name === "m.ts")?.detail).toBe("Module");
  expect(changes.find((x) => x.name === "new.ts")?.kind).toBe("Renamed");
  expect(changes.find((x) => x.name === "c.ts")?.ambiguous).toBe(true);
  expect(trace(right.r, settings).warnings.join(" ")).toContain("unresolved");
});

test("exported signature priority and competing inferred shortcuts", () => {
  const files = {
    "a.ts":
      "export function f(x:number){return x}\nfunction g(){return f(1)}\nfunction h(){return g()}",
  };
  const old = sample(files, "old"),
    head = sample({ "a.ts": files["a.ts"].replace("number", "string") }, "head");
  const changes = compare(old, head).filter((x) => x.name === "f");
  const g = head.r.graph!,
    id = (name: string) => g.nodes.findIndex((n) => n.label === name);
  // Controlled additional edge for the alternative path only.
  g.edges.push({
    from: id("h"),
    to: id("f"),
    type: "REQUESTS",
    layer: "inferred",
    sites: [{ at: g.nodes[id("h")]!.at, rule: "synthetic shortcut" }],
  });
  const result = trace(head.r, settings, changes);
  expect(result.priority).toBe("Critical");
  expect(
    result.rows.filter((x) => x.node === id("h")).map((x) => [x.layer, x.path.length]),
  ).toEqual([
    ["Runtime", 2],
    ["Inferred", 1],
  ]);
  expect(result.rows.every((x) => x.reason.length > 0)).toBe(true);
  expect(() => trace(head.r, { ...settings, depth: 0 })).toThrow();
});
test("type-only imports and implements are separate from runtime and unrelated classes", () => {
  const { r } = sample(
    {
      "api.ts": "export interface Contract {run():void}",
      "app.ts":
        "import type {Contract} from './api';export class Impl implements Contract {run(){}};class Other {run(){}}",
    },
    "types",
  );
  const node = r.graph!.nodes.findIndex((n) => n.label === "Contract");
  const rows = trace(r, { ...settings, node }).rows;
  expect(rows.map((x) => x.layer)).toEqual(["Type only", "Type import"]);
  expect(rows.some((x) => r.graph!.nodes[x.node]?.label === "Other")).toBe(false);
});
test("trivia has no seeds, literals and line-sensitive changes remain behavioral", () => {
  const old = sample(
    {
      "a.ts": "export function f(){return 1}",
      "x.ts": "export function x(){return 'a b'}",
      "doc.ts": "// original\nfunction doc(){return 1}",
    },
    "old",
  );
  const head = sample(
    {
      "a.ts": "export function f(){return\n 1}",
      "x.ts": "export function x(){return 'ab'}",
      "doc.ts": "// updated\nfunction doc(){return 1}",
    },
    "new",
  );
  const changes = compare(old, head);
  for (const name of ["x", "f"])
    expect(changes.find((c) => c.name === name)?.detail).toBe("Implementation");
  const doc = changes.find((c) => c.name === "doc.ts")!;
  expect(doc.detail).toBe("Comment only");
  expect(trace(head.r, settings, [doc]).seeds).toEqual([]);
});
