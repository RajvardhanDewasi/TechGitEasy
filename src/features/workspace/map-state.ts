import type { LayoutReply } from "@/workers/map.worker";
import { executionBudget } from "./execution-budget";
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
  const request = useRef<((options: Options) => void) | null>(null);
  useEffect(() => {
    if (!active) return;
    let worker: Worker | undefined,
      ready = false,
      failed = false,
      disposed = false,
      seq = 0;
    let latest: Options | undefined,
      running: Options | undefined,
      budget: ReturnType<typeof executionBudget> | undefined;
    const fail = () => {
      if (disposed || failed) return;
      failed = true;
      budget?.stop();
      worker?.terminate();
      if (latest) set({ options: latest });
    };
    // Coalesce filter changes while the bundle loads or an earlier layout runs.
    function dispatch() {
      if (!ready || running || !latest || !worker || failed || disposed) return;
      running = latest;
      budget = executionBudget(20000, fail);
      budget.start();
      try {
        worker.postMessage({ id: ++seq, options: running });
      } catch {
        fail();
      }
    }
    request.current = (next) => {
      latest = next;
      if (failed) set({ options: next });
      else dispatch();
    };
    try {
      worker = new Worker(new URL("../../workers/map.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.onerror = worker.onmessageerror = fail;
      worker.onmessage = ({ data }: MessageEvent<LayoutReply>) => {
        if (disposed || failed) return;
        if (data.type === "READY") {
          ready = true;
          dispatch();
          return;
        }
        if (!running || data.id !== seq) return;
        budget?.stop();
        const completed = running;
        running = undefined;
        if (completed === latest) set({ options: completed, scene: data.scene });
        else dispatch();
      };
      worker.postMessage({ graph: source(g) });
    } catch {
      fail();
    }
    return () => {
      disposed = true;
      request.current = null;
      budget?.stop();
      worker?.terminate();
    };
  }, [g, retry, active]);
  useEffect(() => {
    if (active) request.current?.(options);
  }, [options, g, retry, active]);
  return {
    scene: reply?.scene,
    pending: reply?.options !== options,
    retry: () => bump((x) => x + 1),
  };
}
