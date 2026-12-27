import { useState } from "react";
import { examples, schema, type Rules } from "@/analysis/boundaries";
import type { Result, Span } from "@/analysis/semantic/model";
import { Rows } from "./semantic";
import { useRevisionJob } from "./revision-job";
import { output } from "./report-output";
export default function Boundaries({ r, go }: { r: Result; go: (s: Span) => void }) {
  const [rules, set] = useState<Rules>(examples),
    [text, edit] = useState(JSON.stringify(examples, null, 2)),
    [notice, say] = useState(""),
    [report, show] = useState<ReturnType<typeof import("@/analysis/boundaries").checkRules>>();
  const job = useRevisionJob();
  function update(data: Rules) {
    set(data);
    edit(JSON.stringify(data, null, 2));
    say("");
    show(undefined);
  }
  function apply(raw: string) {
    try {
      if (raw.length > 64000) throw Error();
      update(schema.parse(JSON.parse(raw)));
      say("Configuration validated.");
    } catch {
      say("Rejected. Use the displayed JSON schema with relative paths and up to 40 rules.");
    }
  }
  const dirty = text !== JSON.stringify(rules, null, 2);
  return (
    <div className="stack">
      <p>
        Local review only. Edit the JSON to add or change boundaries. Prefixes match whole
        directories or files. Layers run from consumers to providers. First match wins.
        Unresolved imports cannot establish violations.
      </p>
      <textarea
        className="box h-56 font-mono"
        aria-label="Architecture rules JSON"
        maxLength={64000}
        value={text}
        onChange={(e) => {
          edit(e.target.value);
          show(undefined);
        }}
      />
      <div className="bar">
        <button className="pill" onClick={() => apply(text)}>
          Validate rules
        </button>
        <label>
          Import rules{" "}
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f)
                try {
                  apply(f.size <= 64000 ? await f.text() : "");
                } catch {
                  say("Cannot read file.");
                }
            }}
          />
        </label>
        <button className="pill" disabled={dirty} onClick={() => output("rules", "JSON", text)}>
          Export rules
        </button>
      </div>
      <p role="status">{notice}</p>
      <fieldset disabled={dirty || job.busy}>
        {rules.map((rule, i) => (
          <div key={i} className="bar">
            <label>
              <input
                type="checkbox"
                checked={rule.enabled}
                onChange={() =>
                  update(rules.map((v, j) => (i === j ? { ...v, enabled: !v.enabled } : v)))
                }
              />{" "}
              {i + 1} · {rule.type}
            </label>
            <select
              aria-label={"Rule severity " + (i + 1)}
              className="pill"
              value={rule.severity}
              onChange={(e) =>
                update(
                  schema.parse(
                    rules.map((v, j) => (i === j ? { ...v, severity: e.target.value } : v)),
                  ),
                )
              }
            >
              {["Error", "Warning", "Info"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
        ))}
        <button
          className="pill"
          onClick={() =>
            job.start({ kind: "rules", rules, r }, (m) => {
              if (m.kind === "rules") show(m.result);
            })
          }
        >
          Check architecture
        </button>
      </fieldset>
      {job.message}
      {report && (
        <>
          <h3>
            {report.count} violations · {r.status} · showing {report.rows.length}
          </h3>
          <Rows
            items={report.rows}
            render={(x) => (
              <button className="jump text-left" onClick={() => go(x.at)}>
                {x.severity} · Rule {x.id} · {x.reason} · {x.at.path}:{x.at.line}
              </button>
            )}
          />
        </>
      )}
    </div>
  );
}
