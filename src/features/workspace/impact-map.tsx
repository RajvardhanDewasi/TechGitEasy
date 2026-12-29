import { useMemo, useState, useEffect } from "react";
import type { Graph } from "@/analysis/graph/build";
import type { Finding } from "@/analysis/impact/trace";
import { defaults, vertex, type Options, type Point } from "@/analysis/graph/scene";
import { MapFlow, type Flow } from "./map-flow";
import { lines } from "./map-art";
import { useLayout } from "./map-state";
import "./imported-map.css";
export default function ImpactMap({
  graph,
  rows,
  pick,
  source,
}: {
  graph: Graph;
  rows: Finding[];
  pick: (row: Finding) => void;
  source: (i: number) => void;
}) {
  const [flow, init] = useState<Flow>(),
    [moved, set] = useState<Record<string, Point>>({});
  const { g, ids, options, edges } = useMemo(() => {
    const edges = [...new Set(rows.flatMap((row) => row.path))];
    const ids = [...new Set(edges.flatMap((i) => [graph.edges[i]!.from, graph.edges[i]!.to]))];
    const idx = new Map(ids.map((n, i) => [n, i]));
    const g = {
      ...graph,
      nodes: ids.map((i) => graph.nodes[i]!),
      edges: edges.map((i) => {
        const e = graph.edges[i]!;
        return { ...e, from: idx.get(e.from)!, to: idx.get(e.to)! };
      }),
      cycles: { modules: [], calls: [] },
    };
    const options: Options = {
      ...defaults,
      view: "All",
      selected: vertex(idx.get(rows[0]!.node)!),
      target: vertex(idx.get(rows[0]!.seed)!),
    };
    return { g, ids, options, edges };
  }, [graph, rows]);
  const { scene, pending, retry } = useLayout(g, options, true);
  useEffect(() => {
    if (!pending && flow && scene) {
      const frame = requestAnimationFrame(() => void flow.fitView({ padding: 0.15 }));
      return () => cancelAnimationFrame(frame);
    }
  }, [flow, pending, scene]);
  if (pending) return <p>Arranging paths…</p>;
  if (!scene)
    return (
      <button className="pill" onClick={retry}>
        Retry layout
      </button>
    );
  const selected = new Set(rows[0]!.path);
  const s = {
    ...scene,
    routes: Object.keys(moved).length ? undefined : scene.routes,
    positions: { ...scene.positions, ...moved },
    wires: scene.wires.map((w) => ({
      ...w,
      path: w.ids.some((id) => selected.has(edges[id]!)),
    })),
  };
  return (
    <div className="import-map">
      <div className="map-stage">
        <MapFlow
          g={g}
          s={s}
          o={options}
          art={lines(g, s, false)}
          init={init}
          dim
          move={(id, p) => set((old) => ({ ...old, [id]: p }))}
          save={() => {}}
          fit={() => void flow?.fitView()}
          select={(id) => {
            const n = ids[Number(id.slice(1))]!,
              row = rows.find((r) => r.node === n);
            if (row) pick(row);
            else source(n);
          }}
          showEdge={(i) => {
            const wire = s.wires[i];
            const row = rows.find((r) => wire?.ids.some((id) => r.path.includes(edges[id]!)));
            if (row) pick(row);
          }}
        />
      </div>
    </div>
  );
}
