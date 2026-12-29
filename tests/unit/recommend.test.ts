import { expect, test } from "vitest";
import { analyze } from "@/analysis/semantic/engine";
import { buildGraph } from "@/analysis/graph/build";
import { A, B } from "../fixtures/legacy/sample/repository";
import { trace } from "@/analysis/impact/trace";
import { compare } from "@/analysis/impact/compare";
import { coverage } from "@/analysis/coverage";
import { recommend } from "@/analysis/recommend";
function run(files: { id: string; path: string; code: string }[], snapshot: string) {
  const r = analyze({ files, repo: "repo", snapshot, manifest: snapshot, partial: false });
  r.graph = buildGraph(r);
  return { r, files: files.map((f) => ({ ...f, hash: f.code })) };
}
const a = run(A.files, "A"),
  b = run(B.files, "B");
const P = "src/domain/portfolio.ts",
  T = "tests/portfolio.test.ts",
  O = "tests/fee.test.ts",
  Z = "tests/label.test.ts",
  I = "tests/summary.test.ts";
const raw = JSON.stringify({
  snapshotId: "A",
  manifest: "A",
  runner: "vitest",
  runId: "fixture",
  records: [
    { testPath: T, sourcePath: P, coveredRanges: [[3, 4]] },
    { testPath: O, sourcePath: P, coveredRanges: [[11, 11]] },
  ],
});
function select({ r }: typeof a, label: string, text?: string) {
  const t = trace(r, {
    node: r.graph!.nodes.findIndex((n) => n.label === label),
    depth: 6,
    change: -1,
  });
  return recommend(r, t, text ? coverage(r, text) : undefined);
}
const value = "calculatePortfolioValue";
const ordered = (x: ReturnType<typeof recommend>) =>
  x.rows.filter((f) => f.tier < 4).map((f) => f.path);
test("hand labels for A and B, static baseline versus per-test evidence", () => {
  const result = select(a, value);
  expect(ordered(result)).toEqual([T, I, O, Z]);
  expect(result.rows.map((x) => x.tier)).toEqual([1, 2, 3, 3, 4]);
  expect(result.rows.filter((x) => x.baseline).map((x) => x.path)).toEqual([T, I, O, Z]);
  expect(result.rows.filter((x) => x.tier <= 2).map((x) => x.path)).toEqual([T, I]);
  expect(select(a, value, raw).rows.map((x) => x.tier)).toEqual([0, 2, 3, 3, 4]);
  expect(ordered(select(a, "legacyFee", raw))).toEqual([O, I, Z, T]);
  expect(ordered(select(b, value, raw))).toEqual([T, I, Z]);
  expect(select(b, value, raw).rows[0]?.tier).toBe(1);
  expect(coverage(a.r, raw.replace('"manifest":"A"', '"manifest":"B"')).label).toContain(
    "Stale",
  );
});
test("historical fee test is excluded from the combined head", () => {
  const edits = compare(a, b),
    o = { depth: 6, change: -1, node: -1 };
  expect(ordered(recommend(a.r, trace(a.r, o, edits, true)))).toContain(O);
  expect(ordered(recommend(b.r, trace(b.r, o, edits)))).toEqual([T, I, Z]);
});
test("aggregate reports never promote and unsafe paths or bounds fail", () => {
  const lcov = "SF:C:\\root\\src\\domain\\portfolio.ts\nDA:3,1\nDA:4,0\nend_of_record";
  expect(coverage(a.r, lcov).summary).toEqual([{ path: P, hits: 1, total: 2 }]);
  expect(select(a, value, lcov).rows[0]?.tier).toBe(1);
  const ist = JSON.stringify({
    [P]: { statementMap: { 0: { start: { line: 3 }, end: { line: 3 } } }, s: { 0: 1 } },
  });
  expect(select(a, value, ist).rows[0]?.tier).toBe(1);
  for (const invalid of [
    raw.replace(P, "../" + P),
    raw.replace("[3,4]", "[4,9999]"),
    "{}",
    lcov.replace("DA:3", "DA:x"),
  ])
    expect(() => coverage(a.r, invalid)).toThrow();
});
test("aliases through a barrel, nested suites, disabled cases and filename-only candidates", () => {
  const files = ["src.ts", "index.ts", "x.spec.ts", "__tests__/helper.js", "skip.test.ts"].map(
    (path, i) => ({
      id: String(i),
      path,
      code: [
        "export function calc(){}",
        "export {calc as fn} from './src'",
        "import {it as check,describe} from 'vitest';import {fn as f} from './index';describe('suite',()=>{check('alias',()=>f())})",
        "function test(){};test('shadow',()=>{})",
        "import {test} from '@jest/globals';test.skip('later',()=>{})",
      ][i]!,
    }),
  );
  const result = select(run(files, "alias"), "calc");
  expect(ordered(result)).toEqual(["x.spec.ts"]);
  expect(result.rows[0]?.tier).toBe(1);
  expect(result.inventories.flatMap((x) => x.definitions.map((d) => d.title)).sort()).toEqual([
    "alias",
    "later",
    "suite",
  ]);
  expect(result.rows.filter((x) => !x.active)).toHaveLength(2);
});

test("micro evaluation against independently enumerated test file labels", () => {
  const cases: [typeof a, string, string[]][] = [
    [a, value, [T, I]],
    [a, "legacyFee", [O, I]],
    [b, value, [T, I]],
  ];
  for (const mode of ["imports", "functions"]) {
    let selected = 0,
      relevant = 0,
      correct = 0,
      total = 0;
    for (const [revision, name, truth] of cases) {
      const report = select(revision, name);
      const active = report.rows.filter((x) => x.active);
      const subset = active.filter((x) => (mode === "imports" ? x.baseline : x.tier <= 2));
      total += active.length;
      selected += subset.length;
      relevant += truth.length;
      correct += subset.filter((x) => truth.includes(x.path)).length;
    }
    expect([correct, selected, relevant, total]).toEqual([
      6,
      mode === "imports" ? 11 : 6,
      6,
      14,
    ]);
  }
});
test("bounded depth, missing tests and comment-only changes", () => {
  const node = a.r.graph!.nodes.findIndex((n) => n.label === value);
  const t = trace(a.r, { node, depth: 1, change: -1 });
  expect(t.partial).toBe(true);
  expect(ordered(recommend(a.r, t))).not.toContain(I);
  const alone = run([{ id: "m", path: "lib.ts", code: "export function f(){}" }], "empty");
  expect(select(alone, "f").rows).toEqual([]);
  const next = run(
    [{ id: "m", path: "lib.ts", code: "// only a comment\nexport function f(){}" }],
    "comment",
  );
  expect(trace(next.r, { node: -1, depth: 5, change: -1 }, compare(alone, next)).seeds).toEqual(
    [],
  );
});
