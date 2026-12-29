import { valid } from "@/analysis/semantic";
import { measure } from "@/analysis/quality";
import { buildGraph } from "@/analysis/graph/build";
import { input, engine, type Reply, type Start } from "@/analysis/semantic/model";
self.onmessage = async ({ data }: MessageEvent<Start>) => {
  if (
    data?.type !== "START_ANALYSIS" ||
    data.version !== engine ||
    data.repo !== data.input?.repo ||
    data.snapshot !== data.input?.snapshot ||
    typeof data.id !== "string" ||
    !(data.mode === "syntax" || data.mode === "semantic") ||
    !Array.isArray(data.input?.files) ||
    data.input.files.some(
      (f) =>
        typeof f?.id !== "string" || typeof f.path !== "string" || typeof f.code !== "string",
    )
  )
    return;
  const { repo, snapshot, version, id } = data;
  const job = { repo, snapshot, version, id };
  const send = (r: Reply) => self.postMessage(r);
  try {
    // Load the compiler and optional incremental support before starting the CPU budget.
    const [{ analyze }, baseline] = await Promise.all([
      import("@/analysis/semantic/engine"),
      data.baseline && data.mode === "semantic"
        ? Promise.all([
            import("@/storage/local"),
            import("@/analysis/semantic/incremental"),
          ]).catch(() => undefined)
        : undefined,
    ]);
    const start = performance.now();
    send({ ...job, type: "ANALYSIS_STARTED" });
    const progress = (stage: string, done = 0, total = 0) =>
      send({
        ...job,
        type: "ANALYSIS_PROGRESS",
        stage,
        done,
        total,
        elapsed: Math.round(performance.now() - start),
      });
    let cached: ReturnType<typeof import("@/analysis/semantic/incremental").plan> | undefined;
    if (data.baseline && baseline) {
      try {
        progress("Checking previous snapshot");
        const [{ localWorkspace }, { hashes, plan }] = baseline;
        const db = localWorkspace(data.baseline.scope);
        const prior = (await db.listImports())
          .find((x) => x.repo === repo)
          ?.history.find((h) => h.snapshot !== snapshot);
        if (prior) {
          const p = await db.openImport(repo, prior.snapshot);
          const old = await db.readSemantic(p.meta);
          if (old && old.repo === repo && valid(old, input(p.meta, p.files)))
            cached = plan(old, hashes(p), data.baseline.hashes);
        }
      } catch {
        cached = undefined;
      }
    }
    const result = analyze(data.input, data.mode, progress, cached?.reuse);
    if (cached)
      result.incremental = {
        reason: cached.reason,
        retained: cached.retained,
        invalidated: cached.invalidated,
      };
    result.graph = buildGraph(result, progress);
    progress("Measuring maintainability");
    result.quality = measure(result);
    send({ ...job, type: "ANALYSIS_COMPLETE", result });
  } catch (e) {
    send({
      ...job,
      type: "ANALYSIS_ERROR",
      message:
        e instanceof RangeError
          ? "Resource limit reached. Try syntax mode or a smaller project."
          : "Analysis failed. Retry with syntax mode or a smaller project.",
    });
  }
};
