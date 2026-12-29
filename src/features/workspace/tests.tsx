import { useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Select } from "@/components/ui/fields";
import { A, B, entity } from "@/analysis/sample/repository";
import { priorities, rank, changeIds, checklist } from "@/analysis/sample/change";
import { download, Evidence, Citation, type ToolProps } from "./tools";
import { go } from "./links";
export default function Tests({ s, id, compare }: ToolProps) {
  const [filter, set] = useState("All priorities");
  const ids = compare ? changeIds(s) : [id],
    rows = rank(s, ids);
  const selected = rows.filter((r) => r.tier < 3);
  return (
    <div className="stack">
      <div className="box stack">
        <div className="bar spread">
          <h2>
            Change · {ids.map((x) => entity(s, x).name).join(", ")} / {s.revision}
          </h2>
          <button
            className="pill"
            onClick={() => download("tests-" + s.revision + ".md", checklist(s, ids))}
          >
            <Download size={15} />
            Export checklist
          </button>
        </div>
        <div className="bar">
          {compare ? (
            [A, B].map((v) => (
              <Link
                className="pill"
                key={v.revision}
                aria-current={v === s ? "page" : undefined}
                href={go("tests", "value", v) + "&compare=1"}
              >
                {v === A ? "A · historical" : "B · head"}
              </Link>
            ))
          ) : (
            <Link className="jump" href={go("impact", id, s)}>
              Choose another change →
            </Link>
          )}
          <Link
            className="jump"
            href={go("reports", id, s) + "&report=tests" + (compare ? "&compare=1" : "")}
          >
            Open test report →
          </Link>
        </div>
        <p>
          {selected.length} of {rows.length} test files linked or changed · Coverage unavailable
          · No tests executed.{" "}
          {compare && s === A ? "Historical evidence only. Deleted tests cannot run on B." : ""}{" "}
          Run the full suite before release.
        </p>
      </div>
      <div className="bar spread">
        <h2>Suggested order</h2>
        <Select aria-label="Test priority" value={filter} onChange={(e) => set(e.target.value)}>
          {["All priorities", ...priorities].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      </div>
      <div className="box" data-tour="tests">
        {rows
          .filter((r) => filter === "All priorities" || filter === r.priority)
          .map((r) => (
            <div className="row" key={r.file.id}>
              <div>
                <span className={"rank rank-" + r.tier}>{r.priority}</span>
                <Citation s={s} id={r.file.id} line={r.hit?.path[0]?.line} />
                {r.hit && (
                  <details>
                    <summary>
                      Why this test · {r.distance} {r.distance === 1 ? "step" : "steps"}
                    </summary>
                    <Evidence s={s} edges={r.hit.path} />
                  </details>
                )}
              </div>
              <span>{r.reason}</span>
            </div>
          ))}
        {!rows.some((r) => filter === "All priorities" || filter === r.priority) && (
          <p>No tests at this priority.</p>
        )}
      </div>
      <p>
        High · direct calls or changed tests. Medium · indirect calls. Low · imports or
        inferences only. Unknown · no supporting path. Ties use distance then path. The
        checklist includes all priorities.
      </p>
    </div>
  );
}
