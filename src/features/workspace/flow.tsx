import { useEffect, useMemo, useState } from "react";
import type { Result, Span } from "@/analysis/semantic/model";
import { flow, sequence, type Step } from "@/analysis/flow";
import { CopyButton } from "@/components/ui/developer";
import { Rows } from "./semantic";
export default function Flow({ r, go }: { r: Result; go: (at: Span) => void }) {
  const g = r.graph!,
    out = useMemo(() => flow(r), [r]);
  const options = useMemo(
    () =>
      g.nodes
        .map((n, i) => ({ n, i }))
        .filter((x) =>
          ["API", "Function", "Method", "Arrow", "Constructor", "Getter", "Setter"].includes(
            x.n.kind,
          ),
        )
        .sort((a, b) => Number(b.n.kind === "API") - Number(a.n.kind === "API")),
    [g],
  );
  const [root, pick] = useState(options[0]?.i),
    [steps, set] = useState<Step[]>([]),
    [playing, play] = useState(false),
    [q, search] = useState("");
  const latest = steps.at(-1),
    at = latest ? latest.to : root;
  const cycle = at !== undefined && steps.some((s) => s.from === at);
  const branches = useMemo(
    () => (cycle || at === undefined || steps.length >= 60 ? [] : (out.get(at) ?? [])),
    [cycle, at, steps.length, out],
  );
  useEffect(() => {
    if (!playing || branches.length !== 1) return;
    const id = setTimeout(() => {
      set([...steps, branches[0]!]);
      if (branches[0]!.to === undefined) play(false);
    }, 900);
    return () => clearTimeout(id);
  }, [playing, branches, steps]);
  if (root === undefined) return <p>No callable or endpoint was indexed.</p>;
  const source = sequence(r, root, steps);
  return (
    <div className="stack">
      <p>
        Static paths only. No runtime observations. Branches show possible links, not execution
        order. Middleware registrations are listed separately from handler calls.
      </p>
      <input
        className="pill"
        aria-label="Filter flow entries"
        value={q}
        placeholder="Endpoint, function or component"
        onChange={(e) => search(e.target.value)}
      />
      <select
        className="pill max-w-full"
        aria-label="Flow entry"
        value={root}
        onChange={(e) => {
          pick(Number(e.target.value));
          set([]);
          play(false);
        }}
      >
        {[
          options.find((o) => o.i === root)!,
          ...options
            .filter(
              (x) =>
                x.i !== root &&
                (x.n.label + " " + x.n.at.path).toLowerCase().includes(q.toLowerCase()),
            )
            .slice(0, 250),
        ].map(({ n, i }) => (
          <option key={i} value={i}>
            {n.label} · {n.kind} · {n.at.path}:{n.at.line}
          </option>
        ))}
      </select>
      <div className="bar">
        <button
          className="pill"
          disabled={branches.length !== 1}
          onClick={() => play(!playing)}
        >
          {playing && branches.length === 1 ? "Pause flow" : "Play flow"}
        </button>
        <button
          className="pill"
          disabled={!steps.length}
          onClick={() => {
            play(false);
            set(steps.slice(0, -1));
          }}
        >
          Previous step
        </button>
        <button
          className="pill"
          onClick={() => {
            play(false);
            set([]);
          }}
        >
          Reset flow
        </button>
      </div>
      {[root, ...steps.map((x) => x.to)].map((i, k) => {
        const n = i === undefined ? undefined : g.nodes[i],
          step = steps[k - 1];
        return (
          <div key={k}>
            {step && (
              <button className="jump" onClick={() => go(step.at)}>
                ↓ {step.label} ·{" "}
                {step.to === undefined
                  ? "Unresolved"
                  : step.inferred
                    ? "Inferred"
                    : "Resolved static"}{" "}
                · line {step.at.line}
              </button>
            )}
            {n && (
              <details className="box">
                <summary>
                  {k + 1} · {n.kind} · {n.label}
                </summary>
                <button className="jump" onClick={() => go(n.at)}>
                  {n.at.path}:{n.at.line}
                </button>
                <p>{out.get(i!)?.length ?? 0} supported branches</p>
              </details>
            )}
          </div>
        );
      })}
      {branches.length ? (
        <>
          <h3>{branches.length > 1 ? "Choose a branch" : "Next step"}</h3>
          <Rows
            items={branches}
            render={(b) => (
              <button
                className="pill"
                onClick={() => {
                  play(false);
                  set([...steps, b]);
                }}
              >
                {b.label} → {b.to === undefined ? "Unresolved" : g.nodes[b.to]!.label} ·{" "}
                {b.inferred ? "inferred · " : ""}L{b.at.line}
              </button>
            )}
          />
        </>
      ) : (
        <p>
          {cycle
            ? "Cycle detected. Playback stopped."
            : steps.length >= 60
              ? "60-step limit."
              : "No further supported target."}
        </p>
      )}
      <CopyButton value={source} label="Copy sequence diagram" />
      <pre className="box overflow-auto">{source}</pre>
    </div>
  );
}
