import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  engine,
  input,
  supported,
  type Result,
  type Reply,
  type Mode,
  type Start,
} from "@/analysis/semantic/model";
import { validGraph } from "@/analysis/graph/build";
import { valid, createIndex } from "@/analysis/semantic";
import type { Project } from "@/ingestion/analyze";
import { executionBudget } from "./execution-budget";
import { device } from "./device";
import { useAccount } from "@/features/account";
export function useAnalysis(project: Project, saved: boolean, auto: boolean, initial?: Result) {
  const { scope } = useAccount();
  const data = useMemo(() => input(project.meta, project.files), [project]);
  const available = data.files.some((f) => supported.test(f.path));
  const [result, publish] = useState<Result>(),
    [status, tell] = useState("Checking local analysis…"),
    [busy, setBusy] = useState(true);
  const active = useRef<AbortController | null>(null);
  const index = useMemo(() => result && createIndex(result), [result]);
  const run = useCallback(
    (mode: Mode) => {
      if (active.current) return;
      const c = new AbortController();
      active.current = c;
      const { repo, snapshot } = data;
      const id = crypto.randomUUID();
      setBusy(true);
      tell("Loading compiler worker…");
      let worker: Worker | undefined;
      const finish = (message: string) => {
        if (active.current !== c) return;
        active.current = null;
        c.abort();
        setBusy(false);
        tell(message);
      };
      const budget = executionBudget(90000, () =>
        finish("Analysis exceeded 90 seconds. Retry with syntax mode or a smaller project."),
      );
      c.signal.addEventListener(
        "abort",
        () => {
          worker?.terminate();
          budget.stop();
        },
        { once: true },
      );
      try {
        worker = new Worker(new URL("../../workers/semantic.worker.ts", import.meta.url), {
          type: "module",
        });
        worker.onmessageerror = worker.onerror = () =>
          finish("Worker failed. Retry with syntax mode.");
        worker.onmessage = async ({ data: r }: MessageEvent<Reply>) => {
          if (
            c.signal.aborted ||
            r.id !== id ||
            r.repo !== repo ||
            r.snapshot !== snapshot ||
            r.version !== engine
          )
            return;
          if (r.type === "ANALYSIS_STARTED") {
            budget.start();
            tell("Analyzing repository…");
            return;
          }
          if (r.type === "ANALYSIS_PROGRESS") {
            tell(
              r.stage +
                (r.total ? " · " + r.done + " / " + r.total : "") +
                " · " +
                r.elapsed +
                " ms",
            );
            return;
          }
          if (r.type === "ANALYSIS_ERROR") {
            finish(r.message);
            return;
          }
          budget.stop();
          worker?.terminate();
          try {
            if (!valid(r.result, data) || !validGraph(r.result.graph, r.result)) {
              finish("Invalid analysis. Retry analysis.");
              return;
            }
            if (saved) {
              tell("Saving semantic analysis…");
              const db = await device(scope);
              await db.saveSemantic(r.result, c.signal);
            }
            if (!c.signal.aborted) {
              publish(r.result);
              finish(
                saved ? "Analysis complete · Saved locally" : "Analysis complete · Memory only",
              );
            }
          } catch {
            finish("Analysis could not be saved. Check local storage and retry.");
          }
        };
        worker.postMessage({
          id,
          repo,
          snapshot,
          version: engine,
          baseline:
            saved && mode === "semantic" && !data.partial
              ? {
                  scope,
                  hashes: project.files.map((f) => [f.path, f.hash] as [string, string]),
                }
              : undefined,
          input: data,
          mode,
          type: "START_ANALYSIS",
        } satisfies Start);
      } catch {
        finish("Unable to load compiler worker. Retry analysis.");
      }
    },
    [data, saved, scope, project],
  );
  useEffect(() => {
    let disposed = false;
    async function load() {
      if (initial) {
        publish(initial);
        tell("Analyzed in memory");
        setBusy(false);
        return;
      }
      if (saved) {
        const cached = await (await device(scope)).readSemantic(project.meta);
        if (disposed) return;
        if (cached && valid(cached, data)) {
          if (!validGraph(cached.graph, cached)) cached.graph = undefined;
          publish(cached);
          tell(
            cached.graph
              ? "Restored local analysis"
              : "Reanalyze to build the dependency graph.",
          );
          setBusy(false);
          return;
        }
      }
      if (auto && available && project.meta.bytes <= 2000000 && !project.meta.partial)
        run("semantic");
      else {
        tell(
          available
            ? "Ready for local analysis"
            : "No supported JavaScript or TypeScript files.",
        );
        setBusy(false);
      }
    }
    void Promise.resolve()
      .then(() => {
        if (!disposed) return load();
      })
      .catch(() => {
        if (!disposed) {
          tell("Unable to restore. Run analysis to rebuild.");
          setBusy(false);
        }
      });
    return () => {
      disposed = true;
      active.current?.abort();
      active.current = null;
    };
  }, [auto, available, data, project, run, saved, scope, initial]);
  function cancel() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    tell("Analysis cancelled. Previous results retained.");
  }
  return { result, status, index, run, busy, cancel, available };
}
