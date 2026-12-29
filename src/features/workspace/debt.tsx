import { useMemo, useState, useEffect, useRef } from "react";
import { defaults, findings, type Limits } from "@/analysis/quality";
import { rules, type Report } from "@/analysis/quality-report";
import type { Result, Span } from "@/analysis/semantic/model";
import { Rows } from "./semantic";
import { output } from "./report-output";

const levels = ["High", "Medium", "Low"];
export default function Debt({
  r,
  go,
  map,
}: {
  r: Result;
  go: (at: Span) => void;
  map: (node: number) => void;
}) {
  const [limits, set] = useState(defaults),
    [query, search] = useState(""),
    [level, filter] = useState(""),
    [sort, order] = useState("Severity"),
    [message, say] = useState("");
  const q = r.quality!,
    nodes = r.graph!.nodes;
  const all = useMemo(() => findings(r, limits), [r, limits]);
  const rows = useMemo(
    () =>
      all
        .filter(
          (f) =>
            (!level || level === f.severity) &&
            [f.symbol, f.at.path, f.rule, f.candidate ? "candidate" : "measured"]
              .join(" ")
              .toLowerCase()
              .includes(query.toLowerCase()),
        )
        .sort((a, b) =>
          sort === "Value"
            ? b.value - a.value
            : sort === "File"
              ? a.at.path.localeCompare(b.at.path) || a.at.line - b.at.line
              : levels.indexOf(a.severity) - levels.indexOf(b.severity),
        ),
    [all, level, query, sort],
  );
  const functions = useMemo(
    () => q.functions.slice().sort((a, b) => b.complexity - a.complexity),
    [q],
  );
  const files = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of all) counts.set(f.at.file, (counts.get(f.at.file) ?? 0) + 1);
    return q.files
      .map((f) => ({
        ...f,
        path: nodes[f.node]!.at.path,
        count: counts.get(nodes[f.node]!.at.file) ?? 0,
      }))
      .sort((a, b) => b.count - a.count || b.coupling - a.coupling);
  }, [q, nodes, all]);
  const status = r.status + (r.limited ? " · Candidate scan limited" : "");
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  function save(format: string) {
    worker.current?.terminate();
    const w = new Worker(new URL("../../workers/quality.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    say("Preparing report…");
    w.onmessage = ({ data }: MessageEvent<string>) => {
      w.terminate();
      say("");
      output("quality", format, data);
    };
    w.onerror = () => {
      w.terminate();
      say("Export failed.");
    };
    const report: Report = {
      repo: r.repo,
      snapshot: r.snapshot,
      version: r.version,
      status,
      limits,
      files,
      functions: functions.map((f) => ({
        ...f,
        at: nodes[f.node]!.at,
        symbol: nodes[f.node]!.label,
      })),
      findings: all,
    };
    w.postMessage({ format, report });
  }
  const lines = files.reduce((n, f) => n + f.lines, 0);
  const density = (c: number, l: number) => (l ? ((100 * c) / l).toFixed(1) + "%" : "—");
  return (
    <section className="stack min-w-0">
      <div className="box stack">
        <h2>Code quality · {status}</h2>
        <p>
          {files.length} files · {lines} lines · {functions.length} functions ·{" "}
          {density(
            files.reduce((n, f) => n + f.comments, 0),
            lines,
          )}{" "}
          comment density · {all.length} findings
        </p>
        <div className="grid grid-cols-3 gap-2">
          {levels.map((l) => (
            <button
              key={l}
              className="box text-left"
              aria-pressed={level === l}
              onClick={() => filter(level === l ? "" : l)}
            >
              {l} · {all.filter((f) => f.severity === l).length}
            </button>
          ))}
        </div>
        <p>
          Complexity distribution · 1–5 {functions.filter((f) => f.complexity <= 5).length} ·
          6–10 {functions.filter((f) => f.complexity > 5 && f.complexity <= 10).length} · 11+{" "}
          {functions.filter((f) => f.complexity > 10).length}
        </p>
        {r.status !== "complete" && (
          <p>
            Incomplete analysis can omit dependencies or inflate unused candidates. Syntax mode
            skips unused checks.
          </p>
        )}
        <details>
          <summary>Methods and thresholds · {r.version}</summary>
          <p>{rules}</p>
          <div className="bar">
            {(Object.keys(defaults) as (keyof Limits)[]).map((k) => (
              <label key={k}>
                {k} &gt;{" "}
                <input
                  className="w-20 rounded border p-1"
                  type="number"
                  min="0"
                  max="1000000"
                  value={limits[k]}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (Number.isInteger(v) && v >= 0 && v <= 1000000)
                      set({ ...limits, [k]: v });
                  }}
                />
              </label>
            ))}
            <button className="pill" onClick={() => set(defaults)}>
              Reset thresholds
            </button>
          </div>
        </details>
        <div className="bar">
          Export all findings{" "}
          {["JSON", "Markdown", "Print / PDF"].map((f) => (
            <button className="pill" key={f} onClick={() => save(f)}>
              {f}
            </button>
          ))}
          <span role="status">{message}</span>
        </div>
      </div>
      <div className="box stack">
        <h2>Findings · {rows.length}</h2>
        <div className="bar">
          <input
            aria-label="Filter quality findings"
            className="rounded border p-2"
            placeholder="File, symbol or rule"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <select aria-label="Severity" value={level} onChange={(e) => filter(e.target.value)}>
            <option value="">All severities</option>
            {levels.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <label>
            Sort by{" "}
            <select value={sort} onChange={(e) => order(e.target.value)}>
              <option>Severity</option>
              <option>File</option>
              <option>Value</option>
            </select>
          </label>
        </div>
        {!all.length ? (
          <p>
            No findings at these thresholds. Review analysis scope before drawing conclusions.
          </p>
        ) : !rows.length ? (
          <p>No findings match these filters. Try another severity or file.</p>
        ) : null}
        <Rows
          items={rows}
          render={(f) => (
            <article className="border-b py-3">
              <button className="text-left underline" onClick={() => go(f.at)}>
                {f.at.path}:{f.at.line}:{f.at.column} · {f.symbol}
              </button>
              <p>
                <strong>
                  {f.severity} · {f.rule}
                </strong>{" "}
                · {f.candidate ? "Candidate" : "Measured"} · {f.value} (threshold {f.threshold})
              </p>
              <p>{f.why}</p>
              <button className="pill" onClick={() => map(f.node)}>
                View in graph
              </button>
              {f.match && (
                <button className="pill" onClick={() => go(f.match!)}>
                  Compare {f.match.path}:{f.match.line}
                </button>
              )}
            </article>
          )}
        />
      </div>
      <div className="box stack">
        <h2>Most complex functions</h2>
        <Rows
          items={functions}
          render={(f) => (
            <button className="py-2 text-left" onClick={() => go(nodes[f.node]!.at)}>
              <strong>
                {f.complexity} · {nodes[f.node]!.label}
              </strong>{" "}
              · {nodes[f.node]!.at.path}:{nodes[f.node]!.at.line} · {f.lines} lines · nesting{" "}
              {f.nesting} · {f.parameters} parameters
            </button>
          )}
        />
      </div>
      <div className="box stack">
        <h2>File hotspots · by finding count</h2>
        <Rows
          items={files}
          render={(f) => (
            <div className="py-2">
              <button
                className="underline"
                onClick={() => {
                  search(f.path);
                  filter("");
                }}
              >
                {f.path} · {f.count} findings
              </button>
              <p>
                {f.lines} lines · {f.bytes} bytes · {density(f.comments, f.lines)} comments ·{" "}
                {f.incoming} in / {f.outgoing} out · coupling {f.coupling} · internal calls{" "}
                {f.calls ? f.internal + "/" + f.calls : "—"}
              </p>
            </div>
          )}
        />
      </div>
    </section>
  );
}
