import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SearchInput, Select } from "@/components/ui/fields";
import { A, B, entity, fileOf, seed, type Snapshot } from "@/analysis/sample/repository";
import { trace } from "@/analysis/sample/paths";
import {
  changes,
  changeIds,
  checklist,
  comparisonText,
  impactText,
  rank,
} from "@/analysis/sample/change";
import { Evidence, Citation, Diagnostics, download, type ToolProps } from "./tools";
import { go } from "./links";
const Canvas = dynamic(() => import("./canvas"));
function Findings({ s, id, depth }: { s: Snapshot; id: string; depth: number }) {
  const all = useMemo(() => trace(s.links, id), [s, id]);
  const hits = useMemo(() => all.filter((h) => h.path.length <= depth), [all, depth]);
  const ids = useMemo(() => [id, ...hits.map((h) => h.id)], [hits, id]);
  const edges = useMemo(() => Array.from(new Set(hits.flatMap((h) => h.path))), [hits]);
  const [focus, select] = useState(hits[0]?.id ?? id);
  const chosen = hits.find((h) => h.id === focus);
  const tests = rank(s, [id]).filter((r) => r.tier < 3);
  return (
    <div className="stack">
      <div className="bar spread">
        <h2>
          {entity(s, id).name} · {s.revision}
        </h2>
        <Citation s={s} id={id} />
      </div>
      <p>
        {entity(s, id).kind === "File" ? "Module imports only." : "Semantic paths."} Potential
        effects require verification.{" "}
        {all.length > hits.length && "Partial result · depth limit reached."}
      </p>
      <div className="facts" data-tour="counts">
        {[
          ["Direct", hits.filter((h) => !h.inferred && h.path.length === 1)],
          ["Indirect", hits.filter((h) => !h.inferred && h.path.length > 1)],
          ["API", hits.filter((h) => entity(s, h.id).kind === "Route")],
          ["UI", hits.filter((h) => entity(s, h.id).kind === "Component")],
          ["Inferred", hits.filter((h) => h.inferred)],
        ].map(([name, set]) => (
          <span key={String(name)}>
            {String(name)} · {set?.length}
          </span>
        ))}
      </div>
      {hits.length ? (
        <>
          <div data-tour="impact" className="impact-map">
            <Canvas
              s={s}
              selected={focus}
              select={select}
              ids={ids}
              edges={edges}
              highlight="None"
              map={false}
            />
          </div>
          <div className="split">
            <div className="box">
              <h2>Potentially affected</h2>
              {hits.map((h) => (
                <button
                  key={h.id}
                  className="row"
                  aria-pressed={h.id === focus}
                  onClick={() => select(h.id)}
                >
                  {entity(s, h.id).name}
                  <span>
                    {h.inferred ? "Inferred" : h.path.length === 1 ? "Direct" : "Indirect"} ·{" "}
                    {h.path.length}
                  </span>
                </button>
              ))}
            </div>
            <div className="box">
              <h2>Evidence path</h2>
              {chosen ? (
                <Evidence s={s} edges={chosen.path} />
              ) : (
                <p>Select a consumer to trace it to the change.</p>
              )}
            </div>
          </div>
        </>
      ) : (
        <p>No dependent path in this sample.</p>
      )}
      <div className="box">
        <h2>Recommended tests · all depths</h2>
        <p>
          {tests.map((t) => t.file.path).join(" · ") || "No linked tests"} · Coverage
          unavailable
        </p>
        <Link className="jump" href={go("tests", id, s)}>
          Review recommended tests →
        </Link>
        <Diagnostics s={s} />
      </div>
    </div>
  );
}
function Comparison() {
  const files = changes.filter((c) => c.kind === "File");
  const [file, pick] = useState("f-value");
  const before = entity(A, file) ? fileOf(A, file).code.split("\n") : [],
    after = entity(B, file) ? fileOf(B, file).code.split("\n") : [];
  return (
    <section className="stack">
      <div className="bar spread">
        <h2>Demonstration · A → B</h2>
        <button className="pill" onClick={() => download("comparison.md", comparisonText())}>
          Export comparison
        </button>
      </div>
      <p>
        B rounds the product to cents, drops the fee and removes its test. The fractional
        expectation stays unchanged. No tests ran.
      </p>
      <div className="bar">
        {files.map((c) => (
          <button
            className="pill"
            key={c.id}
            aria-pressed={file === c.id}
            onClick={() => pick(c.id)}
          >
            {c.status} · {c.name}
          </button>
        ))}
        <p>{files.filter((c) => c.status === "Added").length} files added</p>
      </div>
      <div data-tour="change" className="diff">
        {[before, after].map((lines, i) => (
          <div key={i}>
            <h3>{i ? "After · B" : "Before · A"}</h3>
            <pre tabIndex={0}>
              {lines.length
                ? lines.map((l, j) => (
                    <span key={j} data-edit={before[j] !== after[j] ? (i ? "add" : "del") : ""}>
                      {before[j] !== after[j] ? (i ? "+" : "−") : " "} {j + 1} {l + "\n"}
                    </span>
                  ))
                : "File absent"}
            </pre>
          </div>
        ))}
      </div>
      <h2>Changed functions and potential effects</h2>
      <div className="split equal">
        {[A, B].map((s) => (
          <section className="box" key={s.revision}>
            <h2>{s === A ? "A · Historical" : "B · Head"}</h2>
            {changeIds(s).map((x) => (
              <div key={x} className="py-3">
                <Link className="jump" href={go("impact", x, s)}>
                  {changes.find((c) => c.id === x)?.status} · {entity(s, x).name} →
                </Link>
                <p>
                  {trace(s.links, x)
                    .map((h) => entity(s, h.id).name + (h.inferred ? " (inferred)" : ""))
                    .join(", ") || "No known consumers"}
                </p>
                <Citation s={s} id={x} />
              </div>
            ))}
            <Link className="pill" href={go("tests", seed, s) + "&compare=1"}>
              Review {s.revision} test order
            </Link>
          </section>
        ))}
      </div>
    </section>
  );
}
export default function Impact({ s, id, compare }: ToolProps) {
  const [comparison, mode] = useState(compare),
    [q, search] = useState(""),
    [target, pick] = useState(id),
    [depth, limit] = useState("All");
  const [result, run] = useState<{ id: string; depth: number } | null>({ id, depth: Infinity });
  const node = entity(s, target);
  const matches = s.nodes.filter((n) =>
    (fileOf(s, n.id).path + " " + n.name).toLowerCase().includes(q.toLowerCase()),
  );
  function update(x: string) {
    pick(x);
    run(null);
    search("");
  }
  return (
    <div className="stack">
      <div className="seg">
        {["Analyze a component", "Compare snapshots"].map((x, i) => (
          <button
            key={x}
            data-tour={i ? "compare" : undefined}
            aria-pressed={comparison === !!i}
            onClick={() => {
              mode(!!i);
              window.history.replaceState(
                null,
                "",
                go("impact", target, s) + (i ? "&compare=1" : ""),
              );
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {comparison ? (
        <Comparison />
      ) : (
        <>
          <section className="box stack">
            <div className="bar">
              <SearchInput
                aria-label="Search files and functions"
                placeholder="Find a file or function…"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
              <Select
                aria-label="Change file"
                value={node.file}
                onChange={(e) => update(e.target.value)}
              >
                {s.files.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.path}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Change symbol"
                value={target}
                onChange={(e) => update(e.target.value)}
              >
                <option value={node.file}>Whole file</option>
                {s.symbols
                  .filter((n) => n.file === node.file)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name}
                    </option>
                  ))}
              </Select>
              <Select
                aria-label="Dependency depth"
                value={depth}
                onChange={(e) => {
                  limit(e.target.value);
                  run(null);
                }}
              >
                {["All", "1", "2", "3", "4", "5"].map((d) => (
                  <option key={d} value={d}>
                    Depth · {d}
                  </option>
                ))}
              </Select>
            </div>
            {q && (
              <div className="bar">
                {matches.length
                  ? matches.map((n) => (
                      <button className="pill" key={n.id} onClick={() => update(n.id)}>
                        {n.name}
                      </button>
                    ))
                  : "No matching component"}
              </div>
            )}
            <div className="bar">
              <Button
                onClick={() => {
                  run({ id: target, depth: Number(depth) || Infinity });
                  window.history.replaceState(null, "", go("impact", target, s));
                }}
              >
                Analyze impact
              </Button>
              <button
                className="pill"
                onClick={() => {
                  update(seed);
                  limit("All");
                  window.history.replaceState(null, "", go("impact", seed, s));
                }}
              >
                Reset analysis
              </button>
              {result && (
                <button
                  className="jump"
                  onClick={() =>
                    download(
                      "impact.md",
                      impactText(s, result.id, result.depth) +
                        "\n\n" +
                        checklist(s, [result.id]),
                    )
                  }
                >
                  Export report ↓
                </button>
              )}
            </div>
          </section>
          {result ? (
            <Findings key={result.id + result.depth} s={s} {...result} />
          ) : (
            <p>Choose Analyze impact to trace incoming links.</p>
          )}
        </>
      )}
    </div>
  );
}
