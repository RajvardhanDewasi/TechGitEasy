import { expect, it } from "vitest";
import {
  defaults,
  projector,
  project,
  source,
  vertex,
  type Source,
} from "@/analysis/graph/scene";
import { analyze } from "@/analysis/semantic/engine";
import { buildGraph } from "@/analysis/graph/build";
import { arrange } from "@/features/workspace/layout";
import { drawingBounds, lines, overlaps } from "@/features/workspace/map-art";
it("caps large views after finding paths and preserves the full topology", () => {
  const g: Source = {
    size: 410,
    nodes: Array.from({ length: 410 }, (_, i) => ({
      kind: "File",
      file: "f" + i,
      dir: "dir" + (i % 10),
    })),
    edges: [
      { from: 409, to: 408, type: "IMPORTS", layer: "runtime" },
      { from: 408, to: 402, type: "IMPORTS", layer: "runtime" },
    ],
    cycles: { modules: [], calls: [] },
  };
  expect(project(g, defaults).items).toHaveLength(10);
  const run = projector(g);
  const grouped = run({ ...defaults, connected: true });
  expect(grouped.items).toHaveLength(3);
  expect(grouped.isolated).toBe(7);
  expect(run(defaults)).toEqual(project(g, defaults));
  expect(project(g, { ...defaults, expanded: ["d0"] }).items).toHaveLength(50);
  const opts = {
    ...defaults,
    view: "Files" as const,
    selected: vertex(409),
    target: vertex(402),
  };
  const p = project(g, opts);
  expect(p.items).toHaveLength(300);
  expect(run(opts)).toEqual(p);
  expect(
    run({ ...opts, selected: "", target: "" }).wires.every(
      (w) => !w.path && w.distance === undefined,
    ),
  ).toBe(true);
  expect(run({ ...opts, relation: "CALLS" }).wires).toHaveLength(0);
  expect(run(opts)).toEqual(p);
  expect(p.path).toEqual([0, 1]);
  expect(p.wires.every((w) => w.path)).toBe(true);
  expect(project(g, { ...opts, focus: true }).items).toHaveLength(3);
  expect(project(g, { ...opts, relation: "CALLS" }).path).toBeNull();
  expect(g.nodes).toHaveLength(410);
});
it("preserves evidence, cycle filters, direct and indirect highlights, and non-overlapping labels", () => {
  const r = analyze({
    repo: "r",
    snapshot: "v",
    manifest: "m",
    partial: false,
    files: [
      { id: "a", path: "a.ts", code: "import {b} from './b'; export function a(){b()}" },
      { id: "b", path: "b.ts", code: "import {a} from './a'; export function b(){a()}" },
      { id: "t", path: "t.test.ts", code: "import {a} from './a';function check(){a()}" },
      { id: "api", path: "app/api/items/route.ts", code: "export function GET(){}" },
    ],
  });
  const g = buildGraph(r),
    input = source(g);
  expect(project(input, { ...defaults, view: "All", cycles: true }).items).toHaveLength(4);
  expect(
    project(input, { ...defaults, view: "API" }).wires.some(
      (w) => g.edges[w.ids[0]!]!.type === "HANDLED_BY",
    ),
  ).toBe(true);
  expect(
    project(input, { ...defaults, view: "Tests" }).items.some((m) =>
      m.members.some((i) => g.nodes[i]!.kind === "Test"),
    ),
  ).toBe(true);
  const p = project(input, {
    ...defaults,
    view: "Functions",
    selected: vertex(g.nodes.findIndex((n) => n.label === "check")),
    depth: 2,
    direction: "out",
  });
  expect(p.items.map((x) => x.distance)).toContain(2);
  for (const horizontal of [true, false]) {
    const positions = arrange(
      p.items.map((m) => m.id),
      p.wires,
      horizontal,
      true,
    );
    const boxes = Object.values(positions).map((pt) => ({ ...pt, w: 236, h: 64 }));
    const scene = { ...p, positions };
    const art = lines(g, scene, horizontal);
    expect(lines(g, scene, horizontal, () => false).every((l) => !l.show)).toBe(true);
    const bounds = drawingBounds(scene, art);
    for (const l of art) {
      expect(l.cx - 61).toBeGreaterThanOrEqual(bounds.x);
      expect(l.cy + 10).toBeLessThanOrEqual(bounds.y + bounds.height);
    }
    for (const l of art) if (l.show) boxes.push({ x: l.cx - 61, y: l.cy - 10, w: 122, h: 20 });
    expect(boxes.some((a, i) => boxes.slice(i + 1).some((b) => overlaps(a, b)))).toBe(false);
  }
});
