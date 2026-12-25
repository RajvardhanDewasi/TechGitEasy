import type { Request, Reply } from "@/analysis/impact/job";
import { trace } from "@/analysis/impact/trace";
self.onmessage = async ({
  data: { head, base, id, options, changes: existing },
}: MessageEvent<Request>) => {
  try {
    const start = performance.now();
    const changes = base
      ? (existing ?? (await import("@/analysis/impact/compare")).compare(base, head))
      : [];
    if (base && options.change >= changes.length) throw Error("Invalid change");
    const selected = base
      ? options.change < 0
        ? changes
        : [changes[options.change]!]
      : undefined;
    const before = base ? trace(base.r, options, selected, true) : undefined;
    const after = trace(head.r, options, selected);
    self.postMessage({
      id,
      type: "done",
      report: { before, after, changes, duration: performance.now() - start },
    } satisfies Reply);
  } catch {
    self.postMessage({ id, type: "failed" } satisfies Reply);
  }
};
