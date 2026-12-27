import type { Evolution } from "@/analysis/evolution";
import { clean } from "@/analysis/doc-text";
import { Rows } from "./semantic";
import { output } from "./report-output";
const keys = ["architecture", "technologies", "packages", "quality", "tests"] as const;
const note =
  "Default quality thresholds. Test evidence is static only. No tests executed. Ratios use analyzed modules and physical lines. Shared identities do not imply equivalent behavior.";
export function renderComparison(data: Evolution) {
  const lines = [
    "# Repository comparison",
    note,
    data.sharedNodes +
      " shared node identities · " +
      data.sharedEdges +
      " shared edge identities",
  ];
  for (const item of [data.left, data.right]) {
    lines.push("## " + item.repo, item.snapshot, item.status);
    for (const [k, v] of Object.entries({ ...item.metrics, ...item.normalized }))
      lines.push("- " + k + " · " + (v ?? "N/A"));
    for (const k of keys) lines.push("### " + k, ...item[k].map((s) => "- " + s));
  }
  for (const k of ["nodes", "edges"] as const)
    for (const [label, items] of Object.entries(data[k]))
      lines.push("## " + k + " " + label, ...items.map((x) => "- " + x));
  lines.push(
    "## Introduced cycles",
    ...data.introduced,
    "## Resolved cycles",
    ...data.resolved,
  );
  return clean(lines.join("\n"));
}
export default function Comparison({ data }: { data: Evolution }) {
  return (
    <div className="stack">
      <p>{note}</p>
      <strong>
        {data.sharedNodes} shared node identities · {data.sharedEdges} shared edge identities
      </strong>
      <div className="bar">
        {["Markdown", "JSON", "Print / PDF"].map((format) => (
          <button
            key={format}
            className="pill"
            onClick={() =>
              output(
                "comparison",
                format,
                format === "JSON"
                  ? JSON.stringify(
                      { note, ...data },
                      (_, v) => (typeof v === "string" ? clean(v) : v),
                      2,
                    )
                  : renderComparison(data),
              )
            }
          >
            {format}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {[data.left, data.right].map((s, i) => (
          <section key={i} className="box stack min-w-0 break-all">
            <h3>
              {s.repo} · {s.status}
            </h3>
            <p>{s.snapshot}</p>
            {Object.entries({ ...s.metrics, ...s.normalized }).map(([k, v]) => (
              <div className="bar spread" key={k}>
                {k}
                <strong>{v ?? "N/A"}</strong>
              </div>
            ))}
            {keys.map((k) => {
              const other = new Set((i ? data.left : data.right)[k]);
              return (
                <details key={k} open={k === "technologies" || k === "architecture"}>
                  <summary>
                    {k} · {s[k].length}
                  </summary>
                  <Rows
                    items={s[k]}
                    render={(x) => (
                      <p>
                        {other.has(x) ? "Shared" : "Only here"} · {x}
                      </p>
                    )}
                  />
                </details>
              );
            })}
          </section>
        ))}
      </div>
    </div>
  );
}
