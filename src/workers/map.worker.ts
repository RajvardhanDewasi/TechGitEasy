import { arrange } from "@/features/workspace/layout";
import { projector, type Options, type Source, type Point } from "@/analysis/graph/scene";
let project: ReturnType<typeof projector> | undefined,
  routes: Record<string, Point[]> = {},
  previous = "",
  positions: Record<string, Point> = {};
self.onmessage = ({
  data,
}: MessageEvent<{ graph: Source } | { id: number; options: Options }>) => {
  if ("graph" in data) {
    project = projector(data.graph);
    previous = "";
    return;
  }
  if (!project) return;
  const { id, options } = data;
  try {
    const scene = project(options);
    const ids = scene.items.map((m) => m.id);
    const key = JSON.stringify([
      options.horizontal,
      ids,
      scene.wires.map((w) => [w.from, w.to]),
    ]);
    if (previous !== key) {
      routes = {};
      positions = arrange(ids, scene.wires, options.horizontal, true, routes);
      previous = key;
    }
    self.postMessage({ id, scene: { ...scene, positions, routes } });
  } catch {
    self.postMessage({ id });
  }
};
