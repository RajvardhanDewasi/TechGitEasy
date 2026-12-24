import { test, expect } from "vitest";
import { cases, labels } from "../fixtures/semantic";
import { analyze } from "@/analysis/semantic/engine";
import { normalize, virtual } from "@/analysis/semantic/host";
import type { Result, Mode, Declaration } from "@/analysis/semantic/model";
const input = (files: Record<string, string>) => ({
  repo: "r",
  snapshot: "s",
  manifest: "m",
  partial: false,
  files: Object.entries(files).map(([path, code]) => ({ path, code, id: path })),
});
const run = (files: Record<string, string>, mode?: Mode) => analyze(input(files), mode);
const label = (s: Declaration) => s.at.path + ":" + s.name;
function score(actual: string[], expected: string[]) {
  const left = expected.slice();
  let tp = 0;
  for (const item of actual) {
    const i = left.indexOf(item);
    if (i >= 0) {
      left.splice(i, 1);
      tp++;
    }
  }
  const fp = actual.length - tp,
    fn = left.length,
    ratio = (x: number, y: number) => (y ? x / y : null);
  return {
    tp,
    fp,
    fn,
    precision: ratio(tp, tp + fp),
    recall: ratio(tp, tp + fn),
    f1: ratio(2 * tp, 2 * tp + fp + fn),
  };
}
test("labeled evaluation A–J", () => {
  const results = Object.fromEntries(
    Object.entries(cases).map(([k, v]) => [k, run(v)]),
  ) as Record<keyof typeof cases, Result>;
  const { A, B, C, D, E, F, G, H, I, J } = results;
  const all = Object.values(results);
  const files = all.flatMap((x) => x.files),
    calls = all.flatMap((x) => x.calls);
  const actual = {
    imports: [...B.imports, ...B.exports]
      .filter((x) => x.path)
      .map((x) => x.at.path + ">" + x.path),
    symbols: A.symbols.map(label),
    calls: A.calls
      .filter((x) => x.target)
      .map(
        (x) =>
          x.at.path + ":" + x.at.line + ">" + label(A.symbols.find((s) => s.id === x.target)!),
      ),
    routes: [...E.routes, ...F.routes].map((r) => r.method + " " + r.path),
    react: D.symbols.filter((s) => s.roles.includes("React component")).map(label),
  };
  console.log(
    "EVALUATION",
    JSON.stringify({
      duration: all.map((x) => x.duration),
      files: files.length,
      parsed: files.filter((f) => f.parsed).length,
      calls: calls.length,
      resolved: calls.filter((c) => c.target).length,
    }),
  );
  for (const k of Object.keys(labels) as (keyof typeof labels)[]) {
    console.log(k, JSON.stringify(score(actual[k], labels[k])));
    expect.soft(actual[k].sort()).toEqual(labels[k].slice().sort());
  }
  expect(score([], []).precision).toBeNull();
  expect(B.calls[0]?.at.line).toBe(7);
  expect(B.symbols.find((s) => s.id === B.calls[0]?.target)?.at).toMatchObject({
    line: 2,
    endLine: 5,
  });
  expect(C.symbols.filter((s) => s.name === "f")).toHaveLength(2);
  expect(C.calls.at(-1)?.target).toBeUndefined();
  expect(C.symbols.find((s) => s.id === C.calls[0]?.target)?.qualified).toBe("g.f");
  expect(C.symbols.find((s) => s.id === C.calls[1]?.target)?.qualified).toBe("A.run");
  expect(D.refs.some((r) => r.kind === "JSX" && r.target)).toBe(true);
  expect(D.stats.Hooks).toBe(1);
  expect(E.routes[0]?.middleware).toEqual(["check"]);
  expect(E.routes[0]?.target).toBeTruthy();
  expect(G.operations.map((o) => o.action)).toEqual(["Read", "Create", "Aggregate"]);
  expect(H.status).toBe("partial");
  expect(H.imports.map((x) => x.status)).toEqual(["missing", "external", "computed"]);
  expect(I.symbols.find((s) => s.id === I.calls[0]?.target)?.at.path).toBe("helper.cjs");
  expect(I.imports[0]?.path).toBe("helper.cjs");
  expect(I.exports.some((e) => e.kind === "CommonJS" && e.target)).toBe(true);
  expect(J.symbols[0]?.at).toMatchObject({ line: 2, endLine: 4, start: 7 });
  expect(JSON.parse(JSON.stringify(A))).toEqual(
    JSON.parse(JSON.stringify(run(cases.A)), (k, v) =>
      k === "completed" ? A.completed : k === "duration" ? A.duration : v,
    ),
  );
});
test("rejects ambiguous star exports and type-only calls", () => {
  const r = run({
    "one.ts": "export function f(){}",
    "two.ts": "export function f(){}",
    "barrel.ts": "export * from './one'; export * from './two'",
    "a.ts": "import {f} from './barrel'; import type {f as g} from './two';f();g()",
  });
  expect(r.calls.map((c) => c.target)).toEqual([undefined, undefined]);
});
test("supports static, optional, awaited and type relationships", () => {
  const r = run({
    "a.ts":
      "interface I{} class A implements I {static run(){} async work(){await A.run?.()} } class B extends A{}",
  });
  expect(r.calls[0]).toMatchObject({ optional: true, awaited: true, status: "resolved" });
  expect(
    r.refs
      .filter((x) => x.kind === "Implements" || x.kind === "Extends")
      .map((x) => x.typeOnly),
  ).toEqual([true, false]);
});
test("nearest config and workspace packages, inherited settings and safe limits", () => {
  const r = run({
    "apps/web/tsconfig.json":
      '{"extends":"https://invalid.test/config","compilerOptions":{"paths":{"~/*":["./src/*"]},"plugins":[{"name":"unsafe"}]}}',
    "apps/web/src/lib.ts": "export function f(){}",
    "apps/web/main.ts": "import {f} from '~/lib';import {x} from 'local';f();x()",
    "shared/package.json": '{"name":"local","main":"./index.js"}',
    "shared/index.js": "export function x(){}",
  });
  expect(r.calls.filter((c) => c.target)).toHaveLength(2);
  expect(r.diagnostics.filter((d) => d.code === "CONFIG")).toHaveLength(2);
  const large = Object.fromEntries(
    Array.from({ length: 9 }, (_, i) => [i + ".js", "//" + "a".repeat(450000)]),
  );
  expect(run(large).status).toBe("syntax-only");
});
test("virtual boundary and syntax fallback", () => {
  expect(normalize("../a", "/")).toBeUndefined();
  const fs = virtual(input({ "src\\lib.ts": "export const x=1" }));
  expect(fs.directoryExists("/src")).toBe(true);
  expect(fs.readFile("/src/lib.ts")).toBe("export const x=1");
  expect(fs.fileExists("C:\\outside")).toBe(false);
  const s = run(cases.A, "syntax");
  expect(s.status).toBe("syntax-only");
  expect(s.calls.some((c) => c.target)).toBe(false);
});
test("runtime candidates, shadowing and framework evidence", () => {
  const r = run({
    "api.ts":
      "import express from 'express';import axios from 'axios';const app=express();app.route('/x').post(save);function save(){}; axios.post('/x',{});fetch(dynamic);const router:any={};router.get('/bad',save);app.get(name,save)",
  });
  expect(r.routes).toHaveLength(2);
  expect(r.requests[0]?.matches).toHaveLength(1);
  expect(r.requests[1]?.url).toBeUndefined();
  expect(r.calls.filter((c) => c.target)).toHaveLength(0);
});
