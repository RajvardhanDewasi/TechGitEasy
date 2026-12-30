import { arrange, compact } from "@/features/workspace/layout";
import {
  type Scene,
  projector,
  type Options,
  type Source,
  type Point,
} from "@/analysis/graph/scene";
export type LayoutReply = { type: "READY" } | { type: "RESULT"; id: number; scene?: Scene };
function send(reply: LayoutReply) {
  self.postMessage(reply);
}
const cache = new Map<string, Record<string, Point>>();
let arc = false;
let project: ReturnType<typeof projector> | undefined,
  routes: Record<string, Point[]> = {},
  previous = "",
  positions: Record<string, Point> = {};
self.onmessage = ({
  data,
}: MessageEvent<{ graph: Source } | { id: number; options: Options }>) => {
  if ("graph" in data) {
    cache.clear();
    arc = !!data.graph.architecture;
    project = projector(data.graph);
    previous = "";
    send({ type: "READY" });
    return;
  }
  if (!project) return;
  const { id, options } = data;
  try {
    const scene = project(options);
    const ids = scene.items.map((m) => m.id);
    const key = JSON.stringify([
      options.horizontal,
      options.columns,
      ids,
      scene.items.map((m) => m.frame),
      scene.wires.map((w) => [w.from, w.to]),
    ]);
    if (previous !== key) {
      routes = {};
      if (arc) {
        positions =
          cache.get(key) ??
          compact(scene.items, scene.wires, options.horizontal, options.columns);
        cache.set(key, positions);
        if (cache.size > 10) cache.delete(cache.keys().next().value!);
      } else positions = arrange(ids, scene.wires, options.horizontal, true, routes);
      previous = key;
    }
    send({ type: "RESULT", id, scene: { ...scene, positions, routes, arc } });
  } catch {
    send({ type: "RESULT", id });
  }
};
