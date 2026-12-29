import { createQuery, service, topology } from "@/analysis/graph/service";
import { test, expect } from "vitest";
import { A, B } from "../fixtures/legacy/sample/repository";
import { analyze } from "@/analysis/semantic/engine";
import { buildGraph, validGraph } from "@/analysis/graph/build";
import { network, components, pageRank, type Arc } from "@/analysis/graph/network";
const run = (files: { id: string; path: string; code: string }[], snapshot = "s") =>
  analyze({ repo: "controlled", manifest: snapshot, snapshot, partial: false, files });
// Hand labels from REFERENCE_FIXTURE. File names here use the fixture's short IDs.
const imports = [
  "summary model 1",
  "summary value 2",
  "controller auth 1",
  "controller summary 2",
  "route controller 1",
  "left right 1",
  "right left 1",
  "valueTest value 1",
  "summaryTest summary 1",
  "labelTest value 1",
  "loginTest auth 1",
];
const calls = [
  "getSummary loadPosition 6",
  "getSummary calculatePortfolioValue 7",
  "portfolioController requireUser 5",
  "portfolioController getSummary 6",
  "left right 4",
  "right left 4",
  "checkValue calculatePortfolioValue 4",
  "checkSummary getSummary 4",
  "checkLabel describePosition 4",
  "checkLogin requireUser 4",
];
for (const f of [A, B])
  test("reference sites " + f.revision, () => {
    const a = f === A;
    const result = run(f.files, f.revision);
    const g = buildGraph(result);
    const names = (i: number) => g.nodes[i]!.label;
    const file = (i: number) => g.nodes[i]!.at.file.slice(2);
    const triples = (type: string, name: (i: number) => string) =>
      g.edges
        .filter((e) => e.type === type)
        .map((e) => [name(e.from), name(e.to), e.sites[0]!.at.line].join(" "))
        .sort();
    expect(triples("IMPORTS", file)).toEqual(
      [...imports, ...(a ? ["feeTest value 1"] : [])].sort(),
    );
    expect(triples("CALLS", names)).toEqual(
      [
        ...calls,
        ...(a
          ? ["checkFee legacyFee 4", "getSummary legacyFee 8"]
          : ["calculatePortfolioValue roundCents 4"]),
      ].sort(),
    );
    expect(g.edges.filter((e) => e.type === "IMPORTS" && file(e.to) === "value")).toHaveLength(
      a ? 4 : 3,
    );
    expect(g.cycles.modules.map((group) => group.map(file).sort())).toEqual([
      ["left", "right"],
    ]);
    expect(g.cycles.calls.map((group) => group.map(names).sort())).toEqual([["left", "right"]]);
    expect(
      g.unresolved.filter((x) => x.at.file === "f-dispatch").map((x) => x.at.line),
    ).toEqual([1, 4, 5]);
    expect(g.edges.filter((e) => e.type === "HANDLED_BY")).toHaveLength(0);
    expect(g.edges.filter((e) => e.type === "TESTS")).toHaveLength(a ? 5 : 4);
    expect(validGraph(g, result)).toBe(true);
    const first = g.nodes[0]!;
    expect(validGraph({ ...g, nodes: [first, first, ...g.nodes.slice(2)] }, result)).toBe(
      false,
    );
    expect(
      validGraph(
        {
          ...g,
          nodes: [{ ...first, at: { ...first.at, start: 0.5, end: 1 } }, ...g.nodes.slice(1)],
        },
        result,
      ),
    ).toBe(false);
    expect(validGraph(g, { ...result, snapshot: "wrong" })).toBe(false);
    console.log(f.revision, g.stats, g.duration);
    const extended = buildGraph(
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
      ),
    );
    for (const type of ["HANDLED_BY", "REQUESTS", "READS_FROM"]) {
      const e = extended.edges.find((e) => e.type === type)!;
      expect(e.sites[0]?.at.line).toBe(4);
      expect(e.layer).toBe(type === "HANDLED_BY" ? "runtime" : "inferred");
    }
  });
test("retains sites, separates types, deduplicates records and checks identity", () => {
  const r = run([
    {
      id: "x",
      path: "x.ts",
      code: "interface I{} class Base{} class C extends Base implements I{} function f(){} function g(){ f(); f(); prisma.user.update({}) }",
    },
  ]);
  r.calls.push(r.calls[0]!);
  const g = buildGraph(r);
  expect(g.edges.find((e) => e.type === "CALLS")?.sites).toHaveLength(2);
  expect(g.edges.find((e) => e.type === "IMPLEMENTS")?.layer).toBe("type");
  expect(g.edges.find((e) => e.type === "EXTENDS")?.layer).toBe("runtime");
  expect(g.edges.find((e) => e.type === "WRITES_TO")?.layer).toBe("inferred");
  expect(() => buildGraph({ ...r, snapshot: "other" })).toThrow();
});

test("direction, distance, filters, loops, disconnection and rank", () => {
  const edges = [
    { from: 0, to: 1 },
    { from: 0, to: 2 },
    { from: 1, to: 2 },
    { from: 2, to: 3 },
    { from: 3, to: 3 },
  ];
  const g = network(5, edges);
  expect(g.shortest(0, 3)).toEqual([1, 3]);
  expect(g.shortest(3, 0, "in")).toEqual([3, 1]);
  expect(g.shortest(0, 4)).toBeNull();
  expect(g.shortest(0, 3, "out", 1)).toBeNull();
  expect(g.dependencies(0)).toHaveLength(2);
  expect(g.dependents(3, Infinity)).toHaveLength(3);
  expect(g.neighborhood(2).nodes.sort()).toEqual([0, 1, 2, 3]);
  expect(components(g).cycles).toEqual([[3]]);
  const { ranking: scores, converged } = pageRank(g, [0, 1, 2, 3, 4]);
  expect(converged).toBe(true);
  expect(scores[0]!.node).toBe(3);
  expect(scores.reduce((n, x) => n + x.score, 0)).toBeCloseTo(1, 8);
  expect(network(5, edges, (e) => e.to !== 2).shortest(0, 3)).toBeNull();
});
test("independent transitive closure on every three-vertex directed graph", () => {
  for (let mask = 0; mask < 512; mask++) {
    const edges: Arc[] = [];
    const reach = Array.from({ length: 3 }, (_, from) =>
      Array.from({ length: 3 }, (_, to) => {
        const edge = !!(mask & (1 << (3 * from + to)));
        if (edge) edges.push({ from, to });
        return edge || from === to;
      }),
    );
    const g = network(3, edges),
      scc = components(g);
    const ids = [0, 1, 2];
    for (const k of ids)
      for (const i of ids)
        for (const j of ids) if (reach[i]![k] && reach[k]![j]) reach[i]![j] = true;
    for (const i of ids) {
      for (const method of ["dfs", "bfs"] as const)
        expect(
          g
            .walk(i, "out", Infinity, method)
            .map((x) => x.node)
            .sort(),
        ).toEqual(ids.filter((j) => reach[i]![j]));
      for (const j of ids)
        expect(scc.group[i] === scc.group[j]).toBe(reach[i]![j] && reach[j]![i]);
    }
    edges.forEach(({ from, to }, i) => {
      expect(g.out[from]).toContain(i);
      expect(g.incoming[to]).toContain(i);
      const a = scc.group[from]!,
        b = scc.group[to]!;
      if (a !== b) {
        expect(scc.dag[a]).toContain(b);
        expect(scc.order.indexOf(a)).toBeLessThan(scc.order.indexOf(b));
      }
    });
  }
});
test("long chains avoid recursive stack limits", () => {
  const g = network(
    20001,
    Array.from({ length: 20000 }, (_, from) => ({ from, to: from + 1 })),
  );
  expect(components(g).groups.length).toBe(20001);
  expect(g.shortest(0, 20000)).toHaveLength(20000);
});

test("query adapter keeps original indices and excludes type-only cycles", () => {
  const result = run([
    { path: "x.ts", id: "x", code: "import type {T} from './y'; export const x=1" },
    { path: "y.ts", id: "y", code: "import {x} from './x'; export type T=typeof x" },
  ]);
  const g = buildGraph(result);
  const api = service(g, { type: "IMPORTS" });
  const root = api.lookup("file:x")!;
  expect(api.components().cycles).toHaveLength(1);
  expect(g.cycles.modules).toHaveLength(0);
  const view = api.neighborhoodView(root);
  expect(view.nodes).toHaveLength(2);
  expect(view.edges).toHaveLength(2);
  const query = createQuery(topology(g));
  const q = { node: root, direction: "out", depth: 1, type: "IMPORTS" } as const;
  expect(query(q).rows).toHaveLength(1);
  expect(query({ ...q, layer: "runtime" }).rows).toHaveLength(0);
  expect(query({ ...q, layer: "runtime", direction: "in" }).rows).toHaveLength(1);
  expect(validGraph({ ...g, version: "old" }, result)).toBe(false);
});
