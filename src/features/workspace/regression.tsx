import { useEffect, useRef, useState } from "react";
import type { Result, Span } from "@/analysis/semantic/model";
import type { Trace } from "@/analysis/impact/trace";
import { priorities, warning, type Selection } from "@/analysis/recommend";
import type { Request, Reply } from "@/workers/test-selection.worker";
import { Rows } from "./semantic";
import { output } from "./report-output";

export default function Regression({
  publish,
  r,
  t,
  go,
  historical,
}: {
  r: Result;
  t: Trace;
  go: (at: Span) => void;
  publish?: (selection: Selection) => void;
  historical: boolean;
}) {
  const [selection, show] = useState<Selection>(),
    [query, search] = useState(""),
    [priority, filter] = useState(""),
    [order, sort] = useState("Priority"),
    [message, say] = useState("Preparing local recommendations…");
  const ref = useRef<Worker | null>(null);
  function start(data: Request) {
    ref.current?.terminate();
    const worker = new Worker(
      new URL("../../workers/test-selection.worker.ts", import.meta.url),
      { type: "module" },
    );
    ref.current = worker;
    const stop = () => {
      worker.terminate();
      ref.current = null;
    };
    const fail = () => {
      if (worker !== ref.current) return;
      stop();
      say(
        "Could not process this input. Check paths, snapshot, line bounds and the 5 MiB limit. Previous results retained.",
      );
    };
    worker.onerror = fail;
    worker.onmessage = ({ data: m }: MessageEvent<Reply>) => {
      if (worker !== ref.current) return;
      if (m.kind === "error") {
        fail();
        return;
      }
      stop();
      say("");
      if (m.kind === "download") output("regression", m.format, m.text);
      else show(m.selection);
    };
    worker.postMessage(data);
  }
  useEffect(() => {
    start({ kind: "select", r, t });
    return () => ref.current?.terminate();
  }, [r, t]);
  const files = selection?.inventories ?? [];
  const byPath = new Map(files.map((f) => [f.path, f]));
  const all = selection?.rows ?? [];
  const visible = all.filter(
    (x) =>
      (!priority || x.priority === priority) &&
      [x.path, x.reason, ...(byPath.get(x.path)?.definitions.map((d) => d.title) ?? [])]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  if (order === "Path") visible.sort((a, b) => a.path.localeCompare(b.path));
  if (order === "Distance")
    visible.sort((a, b) => (a.distance || Infinity) - (b.distance || Infinity));
  const cov = selection?.coverage;
  const source = (at: Span, label: string) => (
    <button className="jump text-left" onClick={() => go(at)}>
      {label} · {at.path}:{at.line}
    </button>
  );
  return (
    <section className="box stack min-w-0 break-words">
      <h2>
        {historical ? "Historical test evidence · base only" : "Regression checklist · head"}
      </h2>
      <p>{warning}</p>
      <p role="status">{message}</p>
      {message && (
        <button
          className="pill"
          onClick={() => {
            ref.current?.terminate();
            ref.current = null;
            say("");
          }}
        >
          Dismiss / cancel
        </button>
      )}
      {selection && (
        <>
          {!historical && publish && (
            <button className="pill" onClick={() => publish(selection)}>
              Document these recommendations
            </button>
          )}
          <p>
            {files.length} test files and candidates ·{" "}
            {
              files
                .flatMap((f) => f.definitions)
                .filter((d) => d.confirmed && d.kind !== "describe" && !d.disabled).length
            }{" "}
            active static cases · {all.filter((x) => x.tier < 4).length} recommendations
          </p>
          <p>
            File imports reach {all.filter((x) => x.active && x.baseline).length} active files ·
            Strong evidence reaches {all.filter((x) => x.tier <= 2).length}
          </p>
          <details>
            <summary>How priorities work</summary>
            <p>
              High means matching per-test lines or a direct callback reference. Medium means an
              indirect runtime path. Low means inferred or file-level evidence. Unknown means no
              supported link or no active case. Shorter paths break ties within each evidence
              tier.
            </p>
          </details>
          {!files.length && (
            <p>
              No test files detected. Check that the snapshot includes your test directories and
              supported test patterns.
            </p>
          )}
          {!cov && (
            <p>
              Coverage unavailable. Import a local report below to supplement static evidence.
            </p>
          )}
          {t.warnings.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <div className="bar">
            {priorities.map((p) => (
              <button
                className="pill"
                key={p}
                aria-pressed={priority === p}
                onClick={() => filter(priority === p ? "" : p)}
              >
                {p} · {all.filter((x) => x.priority === p).length}
              </button>
            ))}
          </div>
          <div className="bar">
            <input
              className="pill"
              aria-label="Find recommended tests"
              placeholder="File, case or reason"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              className="pill"
              aria-label="Sort tests"
              value={order}
              onChange={(e) => sort(e.target.value)}
            >
              <option>Priority</option>
              <option>Distance</option>
              <option>Path</option>
            </select>
          </div>
          <Rows
            items={visible}
            render={(x) => {
              const f = byPath.get(x.path)!;
              return (
                <article className="border-b py-3">
                  <strong>
                    {x.priority} · {x.reason}
                  </strong>{" "}
                  · {source(f.at, "Open")}
                  {x.covered && (
                    <p>
                      {x.covered.path} · lines {x.covered.start}–{x.covered.end}
                    </p>
                  )}
                  {x.steps.map((s, i) => (
                    <div key={i}>
                      {i + 1}. {source(s.at, s.reason)}
                    </div>
                  ))}
                  <details>
                    <summary>
                      {f.definitions.length} registrations · imports and references
                    </summary>
                    <Rows
                      items={f.definitions}
                      render={(d) =>
                        source(
                          d.at,
                          [
                            d.runner,
                            d.kind,
                            d.title,
                            d.disabled
                              ? "Skipped / todo"
                              : d.confirmed
                                ? "Static definition"
                                : "Candidate",
                          ].join(" · "),
                        )
                      }
                    />
                    <Rows items={f.links} render={(link) => source(link.at, link.reason)} />
                  </details>
                </article>
              );
            }}
          />
          <details>
            <summary>Potentially untested modules · {selection.gaps.length}</summary>
            <p>
              No runtime import path from an active test file. Dynamic calls and setup can be
              missed.
            </p>
            <Rows items={selection.gaps} render={(at) => source(at, "Review")} />
          </details>
          <details open={!!cov}>
            <summary>Local coverage · {cov?.label ?? "optional"}</summary>
            <p>
              Import LCOV, Istanbul coverage-final.json or a per-test manifest. Aggregate counts
              cannot promote individual tests. Kept in memory for this view.
            </p>
            <p>
              Snapshot {r.snapshot} · Manifest {r.manifest}
            </p>
            <input
              className="max-w-full"
              aria-label="Import local coverage"
              type="file"
              accept=".json,.info,.lcov"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  say("Checking coverage…");
                  start({ kind: "select", r, t, file });
                }
                e.target.value = "";
              }}
            />
            {cov && (
              <>
                <button
                  className="pill"
                  onClick={() => {
                    say("Clearing coverage…");
                    start({ kind: "select", r, t });
                  }}
                >
                  Clear coverage
                </button>
                <Rows
                  items={cov.summary}
                  render={(row) => (
                    <div>
                      {row.path} ·{" "}
                      {cov.label.startsWith("Per-test") ? (
                        row.hits + " reported ranges"
                      ) : (
                        <>
                          <meter value={row.hits} max={row.total} /> {row.hits} / {row.total}{" "}
                          hit records
                        </>
                      )}
                    </div>
                  )}
                />
              </>
            )}
          </details>
          <div className="bar">
            Export {historical ? "historical evidence" : "test checklist"}
            {["JSON", "Markdown", "Print / PDF"].map((format) => (
              <button
                key={format}
                className="pill"
                onClick={() => {
                  say("Preparing checklist…");
                  start({ kind: "export", selection, historical, format });
                }}
              >
                {format}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
