import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useAccount } from "@/features/account";
import type { Project } from "@/ingestion/analyze";
import { input, type Result, type Span } from "@/analysis/semantic/model";
import { createIndex, valid } from "@/analysis/semantic";
import { validGraph } from "@/analysis/graph/build";
import { cacheKey, readReport, type Request, type Reply } from "@/analysis/impact/job";
import type { Settings } from "@/analysis/impact/trace";
import { caution, type Data } from "@/analysis/impact/report";
import type { Imported } from "@/storage/local";
import { device } from "./device";
import { Exports, Findings } from "./impact-results";
import { GraphExplorer } from "./graph-explorer";
import { Rows } from "./semantic";
import "./review.css";
const Regression = dynamic(() => import("./regression"), { ssr: false });
const Diff = dynamic(() => import("./impact-diff"), { ssr: false });
const Source = dynamic(() => import("./source"), { ssr: false });
const ImportedMap = dynamic(() => import("./imported-map"), { ssr: false });
type Props = {
  pair?: import("@/analysis/revisions").Pair;
  publish?: (data: Data, selection?: import("@/analysis/recommend").Selection) => void;
  tests: boolean;
  toggleTests: () => void;
  project: Project;
  r: Result;
  saved: boolean;
  initial?: number;
  active: boolean;
  go: (s: Span) => void;
  map: (i: number) => void;
  ask: (i: number) => void;
  lock: (busy: boolean) => void;
  busy: boolean;
};
type Session = Data & { previous?: Project; cached: boolean };
function execute(request: Request, signal: AbortSignal) {
  return new Promise<Reply>((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker(new URL("../../workers/impact.worker.ts", import.meta.url), {
      type: "module",
    });
    function stop() {
      worker.terminate();
      signal.removeEventListener("abort", abort);
    }
    function abort() {
      stop();
      reject(Error("Analysis interrupted."));
    }
    signal.addEventListener("abort", abort, { once: true });
    worker.onerror = abort;
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (data.id === request.id) {
        stop();
        resolve(data);
      }
    };
    try {
      worker.postMessage(request);
    } catch {
      abort();
    }
  });
}
export default function Review({
  pair,
  publish,
  tests,
  toggleTests,
  project,
  r,
  saved,
  initial,
  active,
  go,
  map,
  ask,
  lock,
  busy,
}: Props) {
  const { scope } = useAccount(),
    g = r.graph!;
  const [history, list] = useState<Imported["history"]>([]),
    [baseId, choose] = useState(pair?.base.r.snapshot ?? ""),
    [node, pick] = useState(initial ?? 0),
    [depth, limit] = useState(pair?.data.options.depth ?? 6),
    [q, filter] = useState("");
  const [job, show] = useState<Session | undefined>(
      pair ? { ...pair.data, previous: pair.base.project, cached: false } : undefined,
    ),
    [message, say] = useState(""),
    [running, run] = useState(false);
  const control = useRef<AbortController | null>(null);
  useEffect(() => {
    let live = true;
    if (saved)
      void device(scope)
        .then((db) => db.listImports())
        .then((items) => {
          if (live)
            list(
              items
                .find((i) => i.repo === r.repo)
                ?.history.filter((s) => s.snapshot !== r.snapshot) ?? [],
            );
        })
        .catch(() => {
          if (live) say("Local snapshot history unavailable.");
        });
    return () => {
      live = false;
      control.current?.abort();
      lock(false);
    };
  }, [scope, r, saved, lock]);
  const candidates = useMemo(
    () =>
      g.nodes
        .map((n, i) => ({ n, i }))
        .filter(({ n }) =>
          (n.label + " " + n.at.path + " " + n.kind).toLowerCase().includes(q.toLowerCase()),
        ),
    [g, q],
  );
  function cancel() {
    control.current?.abort();
    control.current = null;
    lock(false);
    run(false);
    say("Cancelled. Previous results retained.");
  }
  async function start(options: Settings, revision: string, force = false) {
    if (control.current || busy) return;
    const c = new AbortController(),
      { signal } = c;
    control.current = c;
    run(true);
    lock(true);
    say("Checking local evidence…");
    try {
      const db = saved ? await device(scope) : undefined;
      let previous: Project | undefined, base: Result | undefined;
      if (revision && pair) {
        previous = pair.base.project;
        base = pair.base.r;
      }
      if (revision && db) {
        previous = await db.openImport(r.repo, revision);
        signal.throwIfAborted();
        const old = await db.readSemantic(previous.meta);
        if (
          !old ||
          !valid(old, input(previous.meta, previous.files)) ||
          !validGraph(old.graph, old)
        )
          throw Error("Analyze the base snapshot first, then reopen this head.");
        base = old;
      }
      signal.throwIfAborted();
      const key = cacheKey(r, base, options);
      let report =
        db && !force ? readReport(await db.readImpact(r.repo, key), r, base) : undefined;
      const cached = !!report;
      signal.throwIfAborted();
      if (!report) {
        say(base ? "Comparing revisions locally…" : "Tracing incoming dependencies…");
        const changes =
          !force &&
          base &&
          job?.base?.snapshot === base.snapshot &&
          job.base.completed === base.completed
            ? job.report.changes
            : undefined;
        const pack = (r: Result, p: Project) => ({
          r,
          files:
            base && !changes
              ? p.files.map(({ path, code, hash }) => ({ path, code, hash }))
              : [],
        });
        const reply = await execute(
          {
            id: crypto.randomUUID(),
            options,
            changes,
            head: pack(r, project),
            base: base && previous ? pack(base, previous) : undefined,
          },
          signal,
        );
        signal.throwIfAborted();
        if (reply.type !== "done")
          throw Error("Worker failed. Retry with a smaller comparison.");
        report = reply.report;
        if (db) await db.saveImpact(r, base, key, report, signal);
      }
      signal.throwIfAborted();
      show({ head: r, base, report, previous, options, cached });
      say(cached ? "Restored local impact report." : "Impact analysis complete.");
    } catch (error) {
      if (!signal.aborted)
        say(
          error instanceof Error && error.message.startsWith("Analyze the base")
            ? error.message
            : "Could not complete analysis. Check local storage and reopen the latest snapshots. Previous results retained.",
        );
    } finally {
      if (c === control.current) {
        control.current = null;
        lock(false);
        run(false);
      }
    }
  }
  if (!active) return null;
  const n = g.nodes[node];
  return (
    <div className="stack review">
      <section className="box stack">
        <div className="bar">
          <h2>{tests ? "Test intelligence" : "Change impact"}</h2>
          <button className="pill" onClick={toggleTests}>
            {tests ? "Inspect impact" : "Recommend regression tests"}
          </button>
        </div>
        {tests && (
          <>
            <p>
              Select a component or compare snapshots to rank test files. Static registrations
              are not execution results.
            </p>
            <details>
              <summary>Discovered test files · {r.testFiles?.length ?? 0}</summary>
              <Rows
                items={r.testFiles ?? []}
                render={(f) => (
                  <div>
                    <strong>{f.path}</strong> ·{" "}
                    {f.definitions.length
                      ? f.definitions.length + " registrations"
                      : "Filename candidate"}
                    <Rows
                      items={f.definitions}
                      render={(d) => (
                        <button className="jump" onClick={() => go(d.at)}>
                          {d.runner} · {d.kind} · {d.title} ·{" "}
                          {d.disabled
                            ? "Disabled"
                            : d.confirmed
                              ? "Static definition"
                              : "Candidate"}{" "}
                          · line {d.at.line}
                        </button>
                      )}
                    />
                  </div>
                )}
              />
            </details>
          </>
        )}
        <p>{caution}</p>
        <div className="bar">
          <label>
            Base{" "}
            <select
              className="pill"
              aria-label="Base snapshot"
              value={baseId}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Hypothetical edit</option>
              {pair && <option value={pair.base.r.snapshot}>PR merge base</option>}
              {history.map((s) => (
                <option key={s.snapshot} value={s.snapshot}>
                  {new Date(s.time).toLocaleString()} · {s.snapshot.slice(0, 12)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Depth{" "}
            <select
              aria-label="Impact depth"
              className="pill"
              value={depth}
              onChange={(e) => limit(Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
        </div>
        {!history.length && (
          <small>
            To compare, save and analyze two revisions of the same GitHub repository or
            same-named ZIP.
          </small>
        )}
        {!baseId && (
          <>
            <div className="bar">
              <input
                className="pill"
                aria-label="Find impact component"
                placeholder="Find file or symbol…"
                value={q}
                onChange={(e) => filter(e.target.value)}
              />
              <select
                className="pill"
                aria-label="Impact component"
                value={node}
                onChange={(e) => pick(Number(e.target.value))}
              >
                {n && (
                  <option value={node}>
                    {n.label} · {n.kind} · {n.at.path}:{n.at.line}
                  </option>
                )}
                {candidates
                  .filter((x) => x.i !== node)
                  .slice(0, 300)
                  .map(({ n, i }) => (
                    <option key={i} value={i}>
                      {n.label} · {n.kind} · {n.at.path}:{n.at.line}
                    </option>
                  ))}
              </select>
            </div>
            {q && (
              <div className="max-h-44 overflow-auto">
                <Rows
                  items={candidates}
                  render={({ n, i }) => (
                    <button
                      className="row"
                      onClick={() => {
                        pick(i);
                        filter("");
                      }}
                    >
                      {n.label} · {n.kind} · {n.at.path}:{n.at.line}
                    </button>
                  )}
                />
              </div>
            )}
          </>
        )}
        <div className="bar">
          {running ? (
            <button className="pill" onClick={cancel}>
              Cancel impact
            </button>
          ) : (
            <button
              className="pill"
              disabled={busy || (!baseId && !n)}
              onClick={() => start({ node: baseId ? -1 : node, depth, change: -1 }, baseId)}
            >
              {baseId ? "Compare snapshots" : "Trace impact"}
            </button>
          )}
          <span role="status">{message}</span>
        </div>
      </section>
      {job && job.report.after.seeds.length > 0 && (
        <button className="pill" onClick={() => ask(job.report.after.seeds[0]!)}>
          Ask AI about head impact
        </button>
      )}
      {job && (
        <Results
          key={cacheKey(r, job.base, job.options) + job.report.duration}
          tests={tests}
          publish={publish}
          data={job}
          project={project}
          go={go}
          map={map}
          busy={busy || running}
          repeat={(change, force) =>
            void start({ ...job.options, change }, job.base?.snapshot ?? "", force)
          }
        />
      )}
    </div>
  );
}
function Results({
  publish,
  tests,
  data,
  project,
  repeat,
  go,
  map,
  busy,
}: {
  tests: boolean;
  publish: Props["publish"];
  data: Session;
  project: Project;
  repeat: (i: number, force: boolean) => void;
  busy: boolean;
  go: (s: Span) => void;
  map: (n: number) => void;
}) {
  const { base, head, options, previous, report } = data,
    { changes, after, before } = report;
  const selected = changes[options.change];
  const [old, side] = useState(!!selected && selected.kind === "Deleted"),
    [diff, show] = useState(Math.max(0, options.change)),
    [at, open] = useState<Span>(),
    [vertex, point] = useState<number>(),
    [dependency, inspect] = useState<number>();
  const r = old && base ? base : head,
    t = old && before ? before : after;
  const index = useMemo(() => base && createIndex(base), [base]);
  const c = changes[diff];
  const link = useMemo(
    () =>
      vertex === undefined || !base
        ? undefined
        : { node: "n" + vertex, completed: base.completed },
    [vertex, base],
  );
  if (previous && base && index && (at || link || dependency !== undefined))
    return (
      <section className="stack">
        <div className="bar">
          <button
            className="pill"
            onClick={() => {
              inspect(undefined);
              point(undefined);
              open(undefined);
            }}
          >
            Back to impact report
          </button>
          Base · {base.snapshot}
        </div>
        {dependency !== undefined ? (
          <GraphExplorer
            graph={base.graph!}
            initial={dependency}
            go={(s) => {
              inspect(undefined);
              open(s);
            }}
          />
        ) : at ? (
          <Source
            project={previous}
            saved
            active
            initial={at}
            r={base}
            index={index}
            architecture={(s) => {
              open(undefined);
              point(Number(s.slice(1)));
            }}
          />
        ) : (
          <ImportedMap
            result={base}
            graph={base.graph!}
            saved
            active
            index={index}
            link={link}
            go={open}
            dependencies={inspect}
          />
        )}
      </section>
    );
  const target = head.graph!.nodes[options.node];
  return (
    <>
      <section className="box stack">
        <div className="bar spread">
          <h2>
            {target
              ? target.label + " · " + target.kind
              : selected
                ? selected.kind + " · " + selected.name
                : "Snapshot comparison"}
          </h2>
          <button className="pill" disabled={busy} onClick={() => repeat(options.change, true)}>
            Recalculate impact
          </button>
        </div>
        <p>
          Depth {options.depth} · {report.duration.toFixed(2)} ms worker computation ·{" "}
          {data.cached ? "Cached" : "Computed"} · {head.repo}
        </p>
        {target && (
          <button className="jump text-left" onClick={() => go(target.at)}>
            {target.at.path}:{target.at.line}
          </button>
        )}
        {base && <p>Base · {base.snapshot}</p>}
        <p>Head · {head.snapshot}</p>
        {!tests && (
          <>
            <Exports data={data} />
            {publish && (
              <button className="pill" onClick={() => publish(data)}>
                Document this impact
              </button>
            )}
          </>
        )}
      </section>
      {base && previous && (
        <>
          <section className="box stack">
            <h2>Changes · {changes.filter((x) => x.scope === "File").length} files</h2>
            <p>
              Trace one change to isolate its callers. The combined view shows the nearest
              change on each side. Comments and formatting do not propagate.
            </p>
            <button className="pill" disabled={busy} onClick={() => repeat(-1, false)}>
              All changes
            </button>
            <Rows
              items={changes.map((x, i) => ({ x, i }))}
              render={({ x, i }) => (
                <div className="bar">
                  <button
                    className="jump text-left"
                    aria-pressed={diff === i}
                    onClick={() => show(i)}
                  >
                    {x.kind} · {x.name} · {x.scope} · {x.detail}{" "}
                    {x.ambiguous ? "· Ambiguous match" : ""}
                  </button>
                  <button
                    className="pill"
                    disabled={busy}
                    aria-label={"Trace " + x.name}
                    onClick={() => repeat(i, false)}
                  >
                    Trace change
                  </button>
                </div>
              )}
            />
            {c && (
              <>
                <p>
                  {c.before ?? "Absent"} → {c.after ?? "Absent"} · {c.name}
                </p>
                <Diff
                  left={previous.files.find((f) => f.path === c.before)?.code ?? ""}
                  right={project.files.find((f) => f.path === c.after)?.code ?? ""}
                  a={base.symbols.find((s) => s.id === c.old)?.at.line ?? 1}
                  b={head.symbols.find((s) => s.id === c.next)?.at.line ?? 1}
                />
                <small>
                  Base on left · Head on right. Monaco diff has a 1.8 second computation budget.
                  Verify large changes in source.
                </small>
              </>
            )}
          </section>
          <div className="bar">
            <button className="pill" aria-pressed={old} onClick={() => side(true)}>
              Base paths · {before?.rows.length}
            </button>
            <button className="pill" aria-pressed={!old} onClick={() => side(false)}>
              Head paths · {after.rows.length}
            </button>
          </div>
        </>
      )}
      {tests ? (
        <Regression
          publish={publish ? (selection) => publish(data, selection) : undefined}
          key={r.snapshot}
          historical={old}
          r={r}
          t={t}
          go={old ? open : go}
        />
      ) : (
        <Findings key={r.snapshot} r={r} t={t} open={old ? open : go} map={old ? point : map} />
      )}
    </>
  );
}
