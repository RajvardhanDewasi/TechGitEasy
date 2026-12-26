import { measure } from "@/analysis/quality";
import { buildGraph } from "@/analysis/graph/build";
import { engine, type Reply, type Start } from "@/analysis/semantic/model";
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
  const start = performance.now();
  try {
    const { analyze } = await import("@/analysis/semantic/engine");
    const progress = (stage: string, done = 0, total = 0) =>
      send({
        ...job,
        type: "ANALYSIS_PROGRESS",
        stage,
        done,
        total,
        elapsed: Math.round(performance.now() - start),
      });
    const result = analyze(data.input, data.mode, progress);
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
