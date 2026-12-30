import { it, expect } from "vitest";
import { classify } from "@/analysis/graph/architecture";
import { analyze } from "@/analysis/semantic/engine";
import { buildGraph } from "@/analysis/graph/build";
import { source, project, defaults } from "@/analysis/graph/scene";
import { compact } from "@/features/workspace/layout";
import { lines, overlaps } from "@/features/workspace/map-art";

it("aggregates actual calls and imports without manufacturing containment or test traffic", () => {
  const r = analyze({
    repo: "local",
    snapshot: "snap",
    manifest: "m",
    partial: false,
    files: [
      {
        id: "a",
        path: "backend/src/controllers/eventController.ts",
        code: "import {list} from '../services/events'; export function events(){return list()}",
      },
      {
        id: "b",
        path: "backend/src/services/events.ts",
        code: "export function list(){return []}",
      },
      {
        id: "c",
        path: "backend/tests/events.test.ts",
        code: "import {list} from '../src/services/events'; test('events',list)",
      },
      {
        id: "d",
        path: "apps/web/src/components/App.tsx",
        code: "export const App=()=> <div/>",
      },
    ],
  });
  const g = buildGraph(r),
    architecture = classify(g, r),
    data = { ...source(g), architecture };
  const opts = { ...defaults, view: "System" as const, limit: 36 };
  const s = project(data, opts);
  expect(s.items.map((m) => m.component!.name).sort()).toEqual(["Backend", "Frontend"]);
  // Both calls and imports are internal to Backend. Only its children show the link.
  expect(s.wires).toHaveLength(0);
  const a = s.items.find((m) => m.component!.name === "Backend")!.id;
  const opened = project(data, { ...opts, view: "Module", branch: a });
  expect(opened.items.every((m) => m.component?.parent === a)).toBe(true);
  expect(opened.items.some((i) => i.component?.path.includes("eventController.ts"))).toBe(true);
  expect(project(data, { ...opts, category: "Tests" }).items).toHaveLength(1);
  expect(project(data, { ...opts, relation: "REQUESTS" }).wires).toHaveLength(0);
  expect(project(data, { ...opts, view: "Detailed" }).items.length).toBe(g.nodes.length);
  const positions = compact(s.items, s.wires, false);
  expect(compact(project(data, { ...opts, selected: a }).items, s.wires, false)).toEqual(
    positions,
  );
});
it("packs large fans, cycles and disconnected nodes in both orientations", () => {
  for (const horizontal of [false, true]) {
    const items = Array.from({ length: 120 }, (_, i) => ({
      id: "n" + i,
      members: [i],
      cycle: false,
    }));
    const wires = items.slice(1, 81).map((m) => ({ from: "n0", to: m.id }));
    wires.push({ from: "n1", to: "n0" });
    const start = performance.now();
    const positions = compact(items, wires, horizontal);
    console.log(
      "120 nodes / 81 links",
      horizontal ? "LR" : "TB",
      Math.round(performance.now() - start),
      "ms",
    );
    const boxes = Object.values(positions).map((p) => ({ ...p, w: 236, h: 64 }));
    expect(boxes).toHaveLength(120);
    expect(boxes.some((a, i) => boxes.slice(i + 1).some((b) => overlaps(a, b)))).toBe(false);
    if (!horizontal) expect(Math.max(...boxes.map((b) => b.x))).toBeLessThan(1200);
  }
});

function fixture(files: Record<string, string>) {
  const r = analyze({
    repo: "local",
    snapshot: "s",
    manifest: "m",
    partial: false,
    files: Object.entries(files).map(([path, code], i) => ({ id: "f" + i, path, code })),
  });
  const g = buildGraph(r);
  const architecture = classify(g, r);
  return { g, architecture, data: { ...source(g), architecture } };
}
it.each([
  ["frontend/src/components/View.tsx", "export function View(){return <main/>}", "Frontend"],
  ["backend/src/server.ts", "export const run=()=>true", "Backend"],
  ["src/index.ts", "export const value=3", "Application"],
])("only projects supported roles for %s", (path, code, role) => {
  const { data } = fixture({ [path]: code });
  const s = project(data, { ...defaults, view: "System" });
  expect(s.items.map((m) => m.component?.name)).toEqual([role]);
  expect(s.wires).toEqual([]);
});
it("partitions full-stack sources before layout, including with legacy expansion IDs", () => {
  const {
    g,
    data,
    architecture: a,
  } = fixture({
    "frontend/src/App.tsx": "export const App=()=> <div/>",
    "backend/src/controllers/photo.ts": "export function list(){return []}",
    "backend/src/routes/photo.routes.ts":
      "import express from 'express'; import {list} from '../controllers/photo';const router=express.Router();router.get('/photos',list);router.post('/photos',list);",
    "backend/src/tests/photo.test.ts": "test('photo',()=>{})",
  });
  const opts = { ...defaults, view: "System" as const, expanded: Object.keys(a.groups) };
  const system = project(data, opts);
  expect(system.items.map((m) => m.component?.name).sort()).toEqual([
    "API Layer",
    "Backend",
    "Frontend",
  ]);
  const api = system.items.find((m) => m.component!.name === "API Layer")!;
  expect(api.component!.endpoints).toBe(2);
  const children = project(data, { ...opts, view: "Module", branch: api.id });
  expect(children.items.map((m) => m.component?.name)).toEqual(["Photo API"]);
  expect(children.items[0]!.members).toEqual(api.members);
  const detailed = project(data, { ...defaults, view: "All" });
  expect(detailed.items).toHaveLength(g.nodes.length);
  expect(detailed.items.filter((m) => g.nodes[m.members[0]!]!.kind === "API")).toHaveLength(2);
  const crossing = g.edges.flatMap((e, i) =>
    a.system[e.from] === api.id &&
    a.system[e.to] !== api.id &&
    e.layer !== "structure" &&
    e.type !== "DEFINES"
      ? [i]
      : [],
  );
  expect(crossing.length).toBeGreaterThan(0);
  expect(system.wires.map((w) => w.ids)).toEqual([crossing]);
  // A second evidence layer must enrich the same wire.
  const edge = data.edges[crossing[0]!]!;
  const mixed = project(
    { ...data, edges: [...data.edges, { ...edge, layer: "inferred" }] },
    opts,
  );
  expect(mixed.wires).toHaveLength(1);
  expect(mixed.wires[0]!.layers).toContain("inferred");
  expect(mixed.wires[0]!.ids).toHaveLength(crossing.length + 1);
  const positions = compact(system.items, system.wires, false);
  expect(lines(g, { ...system, positions, arc: true }, false)).toHaveLength(1);
});

it("collapses eighteen resolved imports to one ordered pair without mutating the graph", () => {
  const files: Record<string, string> = { "backend/src/shared.ts": "export const value=1" };
  for (let i = 0; i < 18; i++)
    files["frontend/src/view" + i + ".ts"] =
      "import {value} from '../../backend/src/shared'; export const result=value;";
  const { data, g } = fixture(files);
  const before = JSON.stringify(g);
  const view = project(data, { ...defaults, view: "System", relation: "IMPORTS" });
  expect(view.wires).toHaveLength(1);
  expect(view.wires[0]!.ids).toEqual(
    g.edges.flatMap((e, i) => (e.type === "IMPORTS" ? [i] : [])),
  );
  expect(view.wires[0]!.ids).toHaveLength(18);
  expect(JSON.stringify(g)).toBe(before);
});
