"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { preview, type Preview } from "@/ingestion/github";
import { Problem, limits } from "@/ingestion/scan";
import type { Project } from "@/ingestion/analyze";
import type { Start, Reply } from "@/ingestion/messages";
import { useAccount } from "@/features/account";
import { Button } from "@/components/ui/button";
import { device, deviceError } from "./device";
import { executionBudget } from "./execution-budget";
import { jobWorker } from "./inspect";
export function Intake({
  url,
  branch,
  file,
  select,
  open,
}: {
  open: (project: Project & { memory?: boolean }) => void;
  url: string;
  branch: string;
  file?: File;
  select: (b: string) => void;
}) {
  const [info, set] = useState<Preview>(),
    [message, tell] = useState(""),
    [busy, wait] = useState(false),
    [result, show] = useState<Project>(),
    [old, existing] = useState<string>(),
    [match, found] = useState<{ repo: string; snapshot: string }>();
  const { scope, account } = useAccount();
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
    },
    [],
  );
  async function run(fn: (signal: AbortSignal) => Promise<void>) {
    if (active.current) return;
    const c = new AbortController();
    active.current = c;
    wait(true);
    try {
      await fn(c.signal);
    } catch (e) {
      if (!c.signal.aborted)
        tell(
          e instanceof Problem
            ? e.message
            : "Unable to access GitHub. Check the address, branch and connection or upload ZIP.",
        );
    } finally {
      if (active.current === c) {
        active.current = null;
        wait(false);
      }
    }
  }
  function cancel() {
    active.current?.abort();
    active.current = null;
    wait(false);
    show(undefined);
    set(undefined);
    existing(undefined);
    found(undefined);
    tell("Import cancelled.");
  }
  async function start(signal: AbortSignal) {
    const id = crypto.randomUUID(),
      worker = jobWorker();
    const budget = executionBudget(limits.extractionTimeoutMs, () => {
      if (signal.aborted) return;
      cancel();
      tell("Extraction exceeded 30 seconds. Try a smaller ZIP.");
    });
    tell("Loading import worker…");
    try {
      const project = await new Promise<Project>((resolve, reject) => {
        signal.addEventListener(
          "abort",
          () => {
            worker.postMessage({ type: "cancel", id });
            reject();
          },
          { once: true },
        );
        worker.onmessageerror = worker.onerror = () =>
          reject(new Problem("Cannot start import worker. Refresh and retry."));
        worker.onmessage = ({ data: r }: MessageEvent<Reply>) => {
          if (r.id !== id || signal.aborted) return;
          if (file && r.type === "extraction-started") budget.start();
          if (r.type === "error") reject(new Problem(r.message));
          if (r.type === "ready") resolve(r.project);
          if (r.type === "progress")
            tell(
              r.stage +
                " · " +
                r.done +
                (r.total ? " / " + r.total : "") +
                " entries · " +
                r.skipped +
                " skipped · " +
                r.bytes +
                " bytes · " +
                r.elapsed +
                " ms",
            );
        };
        worker.postMessage(
          file
            ? { id, type: "zip", file }
            : ({ id, type: "github", info: info! } satisfies Start),
        );
      });
      budget.stop();
      try {
        const rows = await (await device(scope)).listImports();
        signal.throwIfAborted();
        const same = rows.find((r) =>
          r.history.some(
            (h) =>
              h.snapshot === project.meta.snapshot &&
              (project.meta.origin.source === "ZIP" || r.repo === project.meta.repo),
          ),
        );
        if (same) {
          found({ repo: same.repo, snapshot: project.meta.snapshot });
          tell("Unchanged snapshot already saved.");
          return;
        }
        const prior = rows.find((r) => r.repo === project.meta.repo);
        existing(prior?.name);
        if (prior) found({ repo: prior.repo, snapshot: prior.history[0]!.snapshot });
      } catch {
        if (signal.aborted) return;
      }
      show(project);
      tell(
        "Scan complete · " +
          project.files.length +
          " accepted · " +
          project.meta.skips.length +
          " skipped · " +
          project.meta.bytes +
          " bytes · " +
          project.meta.duration +
          " ms",
      );
    } finally {
      worker.terminate();
      budget.stop();
    }
  }

  return (
    <div className="stack">
      {info && (
        <section className="box stack">
          <h2>
            {info.owner}/{info.repo} · Public
          </h2>
          <p>{info.description}</p>
          <p>
            {info.url} · {info.language ?? "Language unavailable"} ·{" "}
            {info.license?.name ?? "License unavailable"}
          </p>
          <p>
            GitHub estimate {info.size} KB · Updated {info.updated_at} · Default{" "}
            {info.default_branch}
          </p>
          <select
            className="control"
            aria-label="Available branches"
            value={info.ref}
            onChange={(e) => select(e.target.value)}
          >
            {[...new Set([info.ref, ...info.branches])].map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <code>{info.commit}</code>
        </section>
      )}
      <p role="status" className="break-all">
        {message}
      </p>
      {!busy &&
        !result &&
        !match &&
        (file || info ? (
          <Button disabled={account.state === "loading"} onClick={() => run(start)}>
            Import {file ? "ZIP" : "public repository"}
          </Button>
        ) : (
          <Button
            onClick={() =>
              run(async (signal) => {
                tell("Retrieving repository information…");
                const data = await preview(url, branch, signal);
                if (!signal.aborted) {
                  set(data);
                  tell("Review the pinned commit before importing.");
                }
              })
            }
          >
            Preview repository
          </Button>
        ))}
      {result && !busy && (
        <>
          <p>
            {result.meta.warnings.join(" ")} Opening a small import starts local analysis.
            Saving keeps accepted files, analysis and diagnostics in this browser profile.
          </p>
          <Button
            onClick={() =>
              run(async (signal) => {
                tell("Saving local repository…");
                try {
                  await (await device(scope)).saveImport(result, signal);
                  if (!signal.aborted) {
                    show(undefined);
                    found({ repo: result.meta.repo, snapshot: result.meta.snapshot });
                    tell("Import complete · Saved locally");
                  }
                } catch (e) {
                  if (!signal.aborted) tell(await deviceError(e));
                }
              })
            }
          >
            {old ? "Save new snapshot of " + old : "Save local repository"}
          </Button>
          <Button variant="outline" onClick={() => open({ ...result, memory: true })}>
            Explore in memory
          </Button>
        </>
      )}
      {match && !busy && (
        <>
          <Button
            onClick={() =>
              run(async (signal) => {
                try {
                  const p = await (await device(scope)).openImport(match.repo, match.snapshot);
                  if (!signal.aborted) open(p);
                } catch (e) {
                  tell(await deviceError(e));
                }
              })
            }
          >
            Open existing repository
          </Button>
          <Link className="jump" href="/workspace/repositories">
            Manage repositories →
          </Link>
        </>
      )}
      {(busy || info || result || match) && (
        <button className="pill" onClick={cancel}>
          {busy ? "Cancel import" : "Start over"}
        </button>
      )}
    </div>
  );
}
