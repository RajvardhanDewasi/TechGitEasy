import { arrange } from "@/features/workspace/layout";
import { project, type Options, type Source, type Point } from "@/analysis/graph/scene";
let graph: Source | undefined,
  previous = "",
  positions: Record<string, Point> = {};
self.onmessage = ({
  data,
}: MessageEvent<{ graph: Source } | { id: number; options: Options }>) => {
  if ("graph" in data) {
    graph = data.graph;
    return;
  }
  if (!graph) return;
  const { id, options } = data;
  try {
    const scene = project(graph, options);
    const ids = scene.items.map((m) => m.id);
    const key = JSON.stringify([
      options.horizontal,
      ids,
      scene.wires.map((w) => [w.from, w.to]),
    ]);
    if (previous !== key) {
      positions = arrange(ids, scene.wires, options.horizontal, true);
      previous = key;
    }
    self.postMessage({ id, scene: { ...scene, positions } });
  } catch {
    self.postMessage({ id });
  }
};
