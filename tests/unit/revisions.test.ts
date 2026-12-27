import { valid } from "@/analysis/semantic";
import { input } from "@/analysis/semantic/model";
import { test, expect, vi, afterEach } from "vitest";
import { pullAddress, pullInfo } from "@/ingestion/revisions";
afterEach(() => vi.unstubAllGlobals());
const url = "https://github.com/org/repo/pull/7",
  signal = new AbortController().signal;
test("PR pins merge base and fork head and paginates read-only", async () => {
  const sha = (n: number) => String(n).repeat(40);
  const request = vi.fn(async (url: string, options: RequestInit) => {
    expect(options.credentials).toBe("omit");
    expect(options.method).toBeUndefined();
    const repo = { private: false, full_name: "org/repo" };
    return Response.json(
      url.includes("/compare/")
        ? { merge_base_commit: { sha: sha(3) } }
        : url.includes("/files?")
          ? Array.from({ length: url.endsWith("=1") ? 100 : 1 }, (_, i) => ({
              filename: "file" + i + url.slice(-1),
              status: "modified",
              additions: 2,
              deletions: 1,
            }))
          : {
              title: "test",
              state: "open",
              changed_files: 101,
              base: { sha: sha(1), repo },
              head: { sha: sha(2), repo: { ...repo, full_name: "fork/repo" } },
            },
    );
  });
  vi.stubGlobal("fetch", request);
  expect(await pullInfo(url, signal)).toMatchObject({
    merge: sha(3),
    head: sha(2),
    fork: "fork/repo",
    incomplete: false,
  });
  expect(request).toHaveBeenCalledTimes(5);
  expect(() => pullAddress(url + "?x")).toThrow();
  vi.stubGlobal("fetch", async () => new Response("", { status: 429 }));
  await expect(pullInfo(url, signal)).rejects.toThrow(/limit/);
});

import { evolution } from "@/analysis/evolution";
import { fixtureVersion } from "./version-fixture";
test("timeline compares identities independently of snapshot and reports cycle changes", async () => {
  const a = await fixtureVersion({
    "a.ts": "import './b';export const a=1",
    "b.ts": "import './a'",
  });
  const b = await fixtureVersion({
    "a.ts": "import './b';export const a=2",
    "b.ts": "export const b=0",
  });
  const result = evolution(a, b);
  expect(result.resolved).toEqual(["a.ts · b.ts"]);
  expect(result.nodes.modified.some((x) => x.includes("Constant"))).toBe(true);
  expect(result.edges.removed.some((x) => x.includes("IMPORTS"))).toBe(true);
  expect(evolution(b, a).introduced).toEqual(result.resolved);
});

import { fixtureProject } from "./version-fixture";
import { build } from "@/analysis/revisions";
import { plan, hashes } from "@/analysis/semantic/incremental";
test("incremental records match clean rebuilds and reverse dependency invalidation", async () => {
  const files: Record<string, string> = {
    "a.ts": "export function a(){return 1}",
    "b.ts": "import {a} from './a';export const b=a()",
    "c.ts": "import {b} from './b';export const c=b",
    "tsconfig.json": "{}",
  };
  for (let i = 0; i < 60; i++)
    files["extra" + i + ".ts"] = Array.from(
      { length: 10 },
      (_, j) => "export function plus" + j + "(x:number){if(x)return x+1;return 0}",
    ).join("\n");
  const one = await fixtureProject(files),
    two = await fixtureProject({ ...files, "a.ts": "export function a(){return 2}" });
  const trees = new Map(),
    base = build(one, { trees });
  const h = hashes(one),
    next = hashes(two);
  const cache = plan(base.r, h, next, trees);
  expect(cache.invalidated).toBe(3);
  expect(cache.retained).toBe(60);
  const normalize = (r: typeof base.r) => ({
    ...r,
    duration: 0,
    completed: 0,
    graph: { ...r.graph, duration: 0, completed: 0 },
  });
  expect(normalize(build(two, cache.reuse).r)).toEqual(normalize(build(two).r));
  expect(normalize(build(two, { declarations: cache.reuse?.declarations }).r)).toEqual(
    normalize(build(two).r),
  );
  expect(plan(base.r, h, next.slice(1)).reuse).toBeUndefined();
  expect(
    plan(
      base.r,
      h,
      next.map(([p, v]) => [p, p === "tsconfig.json" ? "other" : v]),
    ).reuse,
  ).toBeUndefined();
  const warm: number[] = [],
    cold: number[] = [];
  for (let i = 0; i < 7; i++)
    for (const reuse of i % 2 ? [false, true] : [true, false]) {
      const start = performance.now();
      build(two, reuse ? plan(base.r, h, next, trees).reuse : undefined);
      (reuse ? warm : cold).push(performance.now() - start);
    }
  console.info(
    "63 modules · median ms incremental / full",
    warm.sort((a, b) => a - b)[3],
    cold.sort((a, b) => a - b)[3],
  );
}, 30000);

import { checkRules, examples } from "@/analysis/boundaries";
test("boundary rules exclude disabled checks and reject arbitrary fields", async () => {
  const { r } = await fixtureVersion({
    "src/ui/a.ts": "import '../db/b'",
    "src/db/b.ts": "import '../ui/a'",
  });
  expect(checkRules(r, examples).count).toBe(2);
  expect(
    checkRules(
      r,
      examples.map((x) => ({ ...x, enabled: true })),
    ).count,
  ).toBe(4);
  expect(() => checkRules(r, [{ ...examples[0], script: "bad" }])).toThrow();
});

import { roadmap } from "@/analysis/evolution";
import { flow, sequence } from "@/analysis/flow";
import { renderComparison } from "@/features/workspace/comparison";
test("entry learning path, cyclic middleware flow and normalized comparison", async () => {
  const a = await fixtureVersion({
    "index.ts":
      "import express from 'express';import {service} from './lib';const app=express();function guard(){};function endpoint(){service()} app.get('/items',guard,endpoint)",
    "lib.ts": "export function service(){service();missing()}",
  });
  const items = roadmap(a);
  expect(items[0]?.reason).toContain("/items");
  expect(items.map((i) => i.at.path)).toEqual(["index.ts", "lib.ts"]);
  const g = a.r.graph!,
    api = g.nodes.findIndex((n) => n.kind === "API");
  const edges = flow(a.r);
  expect(edges.get(api)?.map((s) => s.label)).toEqual(["Middleware 1", "HANDLED_BY"]);
  const handler = edges.get(api)![1]!,
    call = edges.get(handler.to!)![0]!;
  expect(edges.get(call.to!)!.some((s) => s.to === call.to)).toBe(true);
  expect(edges.get(call.to!)!.some((s) => s.to === undefined)).toBe(true);
  expect(sequence(a.r, api, [handler, call])).toContain("->>");
  const b = await fixtureVersion({ "main.ts": "const x=1" });
  const report = evolution(a, b);
  expect(report.left.normalized["Runtime dependencies / module"]).toBe(0.5);
  expect(report.right.normalized["Complexity / function"]).toBeNull();
  expect(renderComparison(report)).toContain("Repository comparison");
});

test("cached declarations require every supported file exactly once", async () => {
  const p = await fixtureProject({
    "a.ts": "export const a=1",
    "b.ts": "export const b=2",
    "package.json": "{}",
  });
  const { r } = build(p),
    source = input(p.meta, p.files);
  expect(valid(r, source)).toBe(true);
  expect(valid({ ...r, files: r.files.slice(1) }, source)).toBe(false);
  expect(valid({ ...r, files: [r.files[0]!, r.files[0]!] }, source)).toBe(false);
  expect(valid({ ...r, manifest: "stale" }, source)).toBe(false);
});
