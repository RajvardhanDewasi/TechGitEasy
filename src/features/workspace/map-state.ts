import { z } from "zod";
import { defaults, views, type Options, type Scene } from "@/analysis/graph/scene";
import { useEffect, useRef, useState } from "react";
import { source } from "@/analysis/graph/scene";
import type { Graph } from "@/analysis/graph/build";
const id = z.string().regex(/^[nd]\d{1,8}$/);
const position = { x: z.number().min(-1e7).max(1e7), y: z.number().min(-1e7).max(1e7) };
export const schema = z.object({
  options: z.object({
    view: z.enum(views),
    expanded: z.array(id).max(1000),
    kind: z.string().max(40),
    relation: z.string().max(40),
    horizontal: z.boolean(),
    selected: id.or(z.literal("")),
    target: id.or(z.literal("")),
    depth: z.int().min(1).max(12),
    direction: z.enum(["both", "in", "out"]),
    focus: z.boolean(),
    cycles: z.boolean(),
    connected: z.boolean().optional(),
  }),
  viewport: z.object({ ...position, zoom: z.number().min(0.025).max(2.5) }).optional(),
  moved: z.record(id, z.object(position)),
  dim: z.boolean(),
});
export type State = z.infer<typeof schema>;
export const initial: State = { options: defaults, moved: {}, dim: true };
export function useLayout(g: Graph, options: Options, active: boolean) {
  const [reply, set] = useState<{ options: Options; scene?: Scene }>(),
    [retry, bump] = useState(0);
  const worker = useRef<Worker | null>(null),
    seq = useRef(0);
  useEffect(() => {
    if (!active) return;
    const w = new Worker(new URL("../../workers/map.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    w.postMessage({ graph: source(g) });
    return () => {
      worker.current = null;
      w.terminate();
    };
  }, [g, retry, active]);
  useEffect(() => {
    if (!active) return;
    const w = worker.current!,
      id = ++seq.current;
    const timer = setTimeout(() => {
      w.terminate();
      set({ options });
    }, 20000);
    w.onerror = () => {
      clearTimeout(timer);
      set({ options });
    };
    w.onmessage = ({ data }: MessageEvent<{ id: number; scene: Scene }>) => {
      if (data.id !== id) return;
      clearTimeout(timer);
      set({ options, scene: data.scene });
    };
    w.postMessage({ id, options });
    return () => {
      clearTimeout(timer);
      w.onmessage = null;
      w.onerror = null;
    };
  }, [options, g, retry, active]);
  return {
    scene: reply?.scene,
    pending: reply?.options !== options,
    retry: () => bump((x) => x + 1),
  };
}
