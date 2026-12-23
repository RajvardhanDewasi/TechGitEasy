import { useState } from "react";
import { Select, SearchInput } from "@/components/ui/fields";
import { entity, fileOf } from "@/analysis/sample/repository";
import { quality } from "@/analysis/sample/quality";
import { Citation, type ToolProps } from "./tools";
export default function Quality({ s }: ToolProps) {
  const { findings, scores, groups, imports } = quality(s);
  const [q, search] = useState(""),
    [severity, filter] = useState("All severities"),
    [index, pick] = useState(0);
  const rows = findings.filter(
    (f) =>
      (severity === "All severities" || f.severity === severity) &&
      [f.category, entity(s, f.id).name, fileOf(s, f.id).path, f.why]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const item = rows[index] ?? rows[0];
  return (
    <section className="stack">
      <div className="box">
        <h2>Maintainability · Sample {s.revision}</h2>
        <div className="facts">
          {[
            scores.length + " functions",
            "Peak complexity " + Math.max(...scores.map((x) => x.score)),
            imports + " imports",
            groups.length + " cycle",
            ...["Long function", "Large file", "Duplicate candidate"].map(
              (c) =>
                findings.filter((f) => f.category === c).length + " " + c.toLowerCase() + "s",
            ),
          ].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        <p>
          Sample checks · One entry plus each if guard in these functions. Review above 50
          function lines or 300 file lines. Duplicates need 40 identical tokens. The unused
          export is hand-labeled.
        </p>
        <details>
          <summary>Function complexity</summary>
          {scores.map(({ n, score }) => (
            <div className="row" key={n.id}>
              {n.name} · {score}
              <Citation s={s} id={n.id} />
            </div>
          ))}
        </details>
      </div>
      <div className="bar">
        <SearchInput
          aria-label="Search findings"
          placeholder="Filter by issue, file or symbol…"
          value={q}
          onChange={(e) => {
            search(e.target.value);
            pick(0);
          }}
        />
        <Select
          aria-label="Severity"
          value={severity}
          onChange={(e) => {
            filter(e.target.value);
            pick(0);
          }}
        >
          <option>All severities</option>
          <option>Review</option>
          <option>Note</option>
        </Select>
      </div>
      <div className="split">
        <div className="box">
          <h2>Findings · {rows.length}</h2>
          {rows.map((f, i) => (
            <button className="row" aria-pressed={item === f} key={i} onClick={() => pick(i)}>
              <span>
                {f.category}
                <br />
                <code>
                  {entity(s, f.id).name} · L{f.line}
                </code>
              </span>
              <b>{f.severity}</b>
            </button>
          ))}
          {!item && <p>No matching findings.</p>}
        </div>
        {item && (
          <aside className="box stack">
            <h2>{item.category}</h2>
            <Citation s={s} id={item.id} line={item.line} />
            <p>{item.why}</p>
            <h3>Suggested improvement</h3>
            <p>{item.fix}</p>
          </aside>
        )}
      </div>
    </section>
  );
}
