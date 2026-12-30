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
  expect(s.items.map((m) => m.component!.name).sort()).toEqual([
    "Components",
    "Controllers",
    "Services",
  ]);
  expect(s.wires).toHaveLength(1);
  expect(s.wires[0]!.ids.map((i) => g.edges[i]!.type).sort()).toEqual(["CALLS", "IMPORTS"]);
  const a = s.wires[0]!.from;
  const opened = project(data, { ...opts, expanded: [a] });
  expect(opened.items.find((i) => i.frame === a)?.component?.path).toContain(
    "eventController.ts",
  );
  expect(project(data, { ...opts, category: "Tests" }).items).toHaveLength(1);
  expect(project(data, { ...opts, relation: "REQUESTS" }).wires).toHaveLength(0);
  expect(project(data, { ...opts, view: "Detailed" }).items.length).toBe(g.nodes.length);
  const positions = compact(s.items, s.wires, false);
  expect(compact(project(data, { ...opts, selected: a }).items, s.wires, false)).toEqual(
    positions,
  );
  const art = lines(g, { ...s, positions, arc: true }, false);
  expect(art[0]!.label).toBe("2 links");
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
