import dynamic from "next/dynamic";
import { useMemo, useState, useRef, useEffect } from "react";
import type { Result, Span } from "@/analysis/semantic/model";
import { priorities, type Finding, type Trace } from "@/analysis/impact/trace";
import type { Data } from "@/analysis/impact/report";
import { Rows } from "./semantic";
const ImpactMap = dynamic(() => import("./impact-map"), { ssr: false });
export function Exports({ data }: { data: Data }) {
  const ref = useRef<Worker | null>(null),
    [status, say] = useState("");
  useEffect(() => () => ref.current?.terminate(), []);
  function save(format: string) {
    ref.current?.terminate();
    const w = new Worker(new URL("../../workers/impact-export.worker.ts", import.meta.url), {
      type: "module",
    });
    ref.current = w;
    say("Preparing local report…");
    w.onerror = () => {
      say("Export failed.");
      w.terminate();
    };
    w.onmessage = ({ data: text }: MessageEvent<string>) => {
      w.terminate();
      say("");
      if (format === "Print / PDF") {
        const frame = document.createElement("iframe");
        frame.title = "Print impact report";
        frame.style.cssText = "position:fixed;width:1px;height:1px;bottom:0;border:0";
        document.body.append(frame);
        const doc = frame.contentDocument!,
          pre = doc.createElement("pre");
        pre.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;font:10pt monospace";
        pre.textContent = text;
        doc.body.append(pre);
        frame.contentWindow!.onafterprint = () => frame.remove();
        requestAnimationFrame(() => frame.contentWindow?.print());
        return;
      }
      const url = URL.createObjectURL(
          new Blob([text], {
            type: format === "JSON" ? "application/json" : "text/markdown;charset=utf-8",
          }),
        ),
        a = document.createElement("a");
      a.href = url;
      a.download = "techgiteasy-impact." + (format === "JSON" ? "json" : "md");
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const { head, base, report, options } = data;
    w.postMessage({ head, base, report, options, format });
  }
  return (
    <div className="bar">
      <strong>Export report</strong>
      {["JSON", "Markdown", "Print / PDF"].map((f) => (
        <button key={f} className="pill" onClick={() => save(f)}>
          {f}
        </button>
      ))}
      <span role="status">{status}</span>
    </div>
  );
}
export function Findings({
  r,
  t,
  open,
  map,
}: {
  r: Result;
  t: Trace;
  open: (s: Span) => void;
  map: (n: number) => void;
}) {
  const g = r.graph!,
    [layer, set] = useState("All evidence"),
    [distance, filter] = useState("Any distance"),
    [q, find] = useState(""),
    [sort, order] = useState("Distance"),
    [selected, pick] = useState<Finding>(),
    [limit, more] = useState(40);
  const rows = useMemo(
    () =>
      t.rows
        .filter((x) => {
          const n = g.nodes[x.node]!;
          return (
            (layer === "All evidence" ||
              layer === x.layer ||
              (layer === "Test candidates" && x.test) ||
              (layer === "React components" && x.component)) &&
            (distance === "Any distance" ||
              (distance === "Direct") === (x.path.length === 1)) &&
            (n.label + " " + n.at.path + " " + n.kind).toLowerCase().includes(q.toLowerCase())
          );
        })
        .sort((a, b) =>
          sort === "Priority"
            ? priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
            : sort === "Name"
              ? g.nodes[a.node]!.label.localeCompare(g.nodes[b.node]!.label)
              : a.path.length - b.path.length,
        ),
    [t, g, layer, distance, q, sort],
  );
  const row = selected && rows.includes(selected) ? selected : rows[0];
  const shown = useMemo(
    () => (row ? [row, ...rows.filter((x) => x !== row).slice(0, 24)] : []),
    [rows, row],
  );
  const summary = useMemo(() => {
    const nodes = t.rows.filter((x) => !x.layer.includes("import"));
    const count = (a: Finding[]) => new Set(a.map((x) => x.node)).size;
    return [
      ["Components", count(nodes)],
      ["Direct", count(nodes.filter((x) => x.path.length === 1))],
      ["Indirect", count(nodes.filter((x) => x.path.length > 1))],
      ["Files", new Set(nodes.map((x) => g.nodes[x.node]!.at.path)).size],
      [
        "Functions",
        count(
          nodes.filter((x) =>
            ["Function", "Arrow", "Method", "Constructor", "Getter", "Setter"].includes(
              g.nodes[x.node]!.kind,
            ),
          ),
        ),
      ],
      ["APIs", count(nodes.filter((x) => g.nodes[x.node]!.kind === "API"))],
      ["React", count(nodes.filter((x) => x.component))],
      ["Test files", t.tests.length],
      ["DB links", t.operations.length],
      ["Import paths", t.rows.length - nodes.length],
    ];
  }, [g, t]);
  function source(n: number) {
    open(g.nodes[n]!.at);
  }
  return (
    <>
      <section className="box stack">
        <div className="bar">
          <h2>{t.priority} review priority</h2>
          {t.partial && <strong>Partial evidence</strong>}
        </div>
        <p>{t.reason}</p>
        <details>
          <summary>Review starting points · {t.seeds.length}</summary>
          <Rows
            items={t.seeds}
            render={(i) => (
              <button className="row" onClick={() => source(i)}>
                {g.nodes[i]!.label} · {g.nodes[i]!.at.path}:{g.nodes[i]!.at.line}
              </button>
            )}
          />
        </details>
        <div className="bar facts">
          {summary.map(([label, n]) => (
            <span key={label}>
              {label} · {n}
            </span>
          ))}
        </div>
        {t.warnings.map((w) => (
          <p key={w}>{w}</p>
        ))}
        <details>
          <summary>
            Unknown priority · Unresolved sites · {g.unresolved.length} across snapshot
          </summary>
          <Rows
            items={g.unresolved}
            render={(u) => (
              <button className="row" onClick={() => open(u.at)}>
                {u.at.path}:{u.at.line} · {u.rule}
              </button>
            )}
          />
        </details>
        <details>
          <summary>Related database operations · {t.operations.length} inferred links</summary>
          <Rows
            items={t.operations}
            render={(i) => {
              const e = g.edges[i]!;
              return (
                <Rows
                  items={e.sites}
                  render={(s) => (
                    <button className="row" onClick={() => open(s.at)}>
                      {g.nodes[e.from]!.label} {e.type} {g.nodes[e.to]!.label} · {s.detail} ·{" "}
                      {s.at.path}:{s.at.line}
                    </button>
                  )}
                />
              );
            }}
          />
        </details>
        <details>
          <summary>Test candidates · {t.tests.length} files</summary>
          <Rows
            items={t.rows.filter((x) => x.test)}
            render={(x) => (
              <button
                className="row"
                onClick={() => {
                  set("Test candidates");
                  filter("Any distance");
                  find("");
                  pick(x);
                }}
              >
                {g.nodes[x.node]!.at.path} · {x.layer} · {x.path.length} hops to{" "}
                {g.nodes[x.seed]!.label} · {x.path.map((i) => g.edges[i]!.type).join(" ← ")}
              </button>
            )}
          />
        </details>
      </section>
      <section className="box stack">
        <h2>Affected components · {rows.length} paths</h2>
        <div className="bar">
          <input
            className="pill"
            aria-label="Filter affected components"
            placeholder="Name, kind or path"
            value={q}
            onChange={(e) => find(e.target.value)}
          />
          {(
            [
              [
                "Impact evidence",
                layer,
                set,
                [
                  "All evidence",
                  "Runtime",
                  "Inferred",
                  "Type only",
                  "File import",
                  "Type import",
                  "Test candidates",
                  "React components",
                ],
              ],
              ["Impact distance", distance, filter, ["Any distance", "Direct", "Indirect"]],
              ["Sort affected", sort, order, ["Distance", "Priority", "Name"]],
            ] as const
          ).map(([label, value, change, choices]) => (
            <select
              key={label}
              className="pill"
              aria-label={label}
              value={value}
              onChange={(e) => change(e.target.value)}
            >
              {choices.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          ))}
        </div>
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {["Dependent", "Evidence", "Hops", "Priority"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((x) => {
                const n = g.nodes[x.node]!;
                return (
                  <tr key={x.layer + x.node} aria-selected={row === x}>
                    <td>
                      <button className="jump text-left" onClick={() => pick(x)}>
                        {n.label} · {n.kind}
                      </button>
                      <br />
                      {n.at.path}:{n.at.line}
                    </td>
                    <td>
                      {x.layer}
                      {x.test ? " · Test" : ""}
                    </td>
                    <td>{x.path.length}</td>
                    <td>{x.priority}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length > limit && (
            <button className="pill" onClick={() => more(limit + 40)}>
              Show more
            </button>
          )}
        </div>
        {!row ? (
          <p>No matching paths. Check filters and evidence limits.</p>
        ) : (
          <>
            <div className="bar spread">
              <h3>Evidence path · {g.nodes[row.node]!.label}</h3>
              <button className="pill" onClick={() => map(row.node)}>
                Open in architecture
              </button>
            </div>
            <p>
              {row.priority} · {row.reason}
            </p>
            <button className="jump text-left" onClick={() => source(row.seed)}>
              Start at {g.nodes[row.seed]!.label} · {g.nodes[row.seed]!.at.path}
            </button>
            {row.path.map((i) => {
              const e = g.edges[i]!;
              return (
                <div className="bar" key={i}>
                  <button className="jump" onClick={() => source(e.from)}>
                    {g.nodes[e.from]!.label}
                  </button>
                  {e.type} {g.nodes[e.to]!.label} · {e.layer}
                  <Rows
                    items={e.sites}
                    render={(s) => (
                      <button className="pill" onClick={() => open(s.at)}>
                        {s.at.path}:{s.at.line} · {s.rule}
                      </button>
                    )}
                  />
                </div>
              );
            })}
            <small>
              Highlighted path and up to 24 other filtered paths. Arrows point toward
              dependencies. Select a dependent to inspect its evidence.
            </small>
            <ImpactMap
              key={row.node + row.layer + layer + distance + sort + q}
              graph={g}
              rows={shown}
              pick={pick}
              source={source}
            />
          </>
        )}
      </section>
    </>
  );
}
