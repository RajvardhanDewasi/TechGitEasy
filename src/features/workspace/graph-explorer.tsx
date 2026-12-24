import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/fields";
import type { Graph, Layer, Relation } from "@/analysis/graph/build";
import {
  topology,
  type Query,
  type Answer,
  type Response,
  type Request,
} from "@/analysis/graph/service";
import type { Navigate } from "./semantic";

export function GraphSummary({ graph: g, open }: { graph: Graph; open: () => void }) {
  const s = g.stats;
  return (
    <section className="box stack" data-testid="graph-stats">
      <h2>Dependency graph</h2>
      <p>
        {s.nodes} nodes · {s.edges} relationships · {s.imports} imports · {s.calls} calls ·{" "}
        {s.moduleCycles} module cycle{s.moduleCycles === 1 ? "" : "s"} · {s.callCycles} call
        cycle{s.callCycles === 1 ? "" : "s"}
      </p>
      <p>
        {s.typeOnly} type-only · {s.inferred} inferred · {s.unresolved} unresolved site
        {s.unresolved === 1 ? "" : "s"} · {g.duration} ms graph processing
      </p>
      <button className="jump text-left" onClick={open}>
        Inspect dependencies →
      </button>
    </section>
  );
}
export function List<T>({ items, render }: { items: T[]; render: (item: T) => ReactNode }) {
  const [limit, set] = useState(30);
  return (
    <div className="max-h-72 overflow-auto break-all">
      {items.slice(0, limit).map((item, i) => (
        <div key={i}>{render(item)}</div>
      ))}
      {items.length > limit && (
        <button className="pill" onClick={() => set(limit + 30)}>
          Show more · {items.length - limit} remaining
        </button>
      )}
    </div>
  );
}
export function GraphExplorer({
  graph: g,
  go,
  initial = 0,
}: {
  graph: Graph;
  go: Navigate;
  initial?: number;
}) {
  const [q, set] = useState<Query>({ node: initial, direction: "out", depth: 1 });
  const [term, search] = useState(""),
    [target, pick] = useState<number>(),
    [reply, receive] = useState<{ q: Query; answer: Answer }>(),
    [error, fail] = useState(false);
  const sequence = useRef(0);
  const worker = useRef<Worker | null>(null);
  const selected = g.nodes[q.node]!;
  const answer = reply?.q === q ? reply.answer : undefined;
  const matches = useMemo(
    () =>
      g.nodes
        .map((n, i) => ({ n, i }))
        .filter(({ n }) =>
          (n.label + " " + n.at.path + " " + n.kind)
            .toLowerCase()
            .includes(term.trim().toLowerCase()),
        ),
    [g, term],
  );
  const types = useMemo(() => Array.from(new Set(g.edges.map((e) => e.type))).sort(), [g]);
  useEffect(() => {
    const w = new Worker(new URL("../../workers/dependency.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    w.onerror = () => fail(true);
    w.postMessage({ type: "init", data: topology(g) } satisfies Request);
    return () => {
      worker.current = null;
      w.terminate();
    };
  }, [g]);
  useEffect(() => {
    const w = worker.current!;
    const id = ++sequence.current;
    w.onmessage = ({ data }: MessageEvent<Response>) => {
      if (data.id === id) receive({ q, answer: data.answer });
    };
    w.postMessage({ type: "query", q, id } satisfies Request);
    return () => {
      w.onmessage = null;
    };
  }, [q, g]);
  function update(patch: Partial<Query>) {
    set({ ...q, ...patch });
    pick(undefined);
  }
  function node(i: number) {
    const n = g.nodes[i]!;
    return (
      <button
        className="row text-left"
        aria-pressed={q.node === i}
        onClick={() => update({ node: i })}
      >
        {n.label} · {n.kind} · {n.at.path}:{n.at.line}
      </button>
    );
  }
  const path = useMemo(() => {
    if (target === undefined || !answer) return [];
    const rows = new Map(answer.rows.map((x) => [x.node, x]));
    const result: number[] = [];
    let row = rows.get(target);
    while (row?.via !== undefined) {
      result.push(row.via);
      row = rows.get(row.parent!);
    }
    return q.direction === "out" ? result.reverse() : result;
  }, [target, answer, q.direction]);
  function edge(i: number) {
    const e = g.edges[i]!;
    return (
      <div className="box stack break-all">
        <strong>
          {g.nodes[e.from]!.label} → {e.type} → {g.nodes[e.to]!.label}
        </strong>
        <List
          items={e.sites}
          render={(site) => (
            <button className="jump text-left" onClick={() => go(site.at)}>
              {site.at.path}:{site.at.line} · {e.layer} · {site.rule} {site.detail}
            </button>
          )}
        />
      </div>
    );
  }
  return (
    <div className="stack">
      <h2>Dependency Explorer</h2>
      <p>
        {g.mode} · {g.version} · Counts include all layers. Cycles use runtime imports and calls
        separately.
      </p>
      <div className="ws-columns">
        <section className="box stack min-w-0">
          <Input
            aria-label="Search graph nodes"
            placeholder="File, symbol, route or model"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
          <p>{matches.length} nodes</p>
          <List items={matches} render={({ i }) => node(i)} />
          <details>
            <summary>Module importance · PageRank</summary>
            <p>
              {g.iterations} iterations ·{" "}
              {g.converged ? "Converged" : "Iteration limit reached"}
            </p>
            <List
              items={g.ranking}
              render={(x) => (
                <div>
                  {x.score.toFixed(5)} {node(x.node)}
                </div>
              )}
            />
          </details>
          {(["modules", "calls"] as const).map((k) => (
            <details key={k}>
              <summary>
                {k === "modules" ? "Module" : "Call"} cycles · {g.cycles[k].length}
              </summary>
              <List
                items={g.cycles[k]}
                render={(members) => (
                  <div className="box">
                    {members.length} mutually reachable nodes
                    <List
                      items={members}
                      render={(i) => (
                        <button
                          className="row text-left"
                          onClick={() =>
                            update({
                              node: i,
                              type: k === "modules" ? "IMPORTS" : "CALLS",
                              layer: "runtime",
                              depth: 1,
                              direction: "out",
                            })
                          }
                        >
                          {g.nodes[i]!.label} · {g.nodes[i]!.at.path}
                        </button>
                      )}
                    />
                  </div>
                )}
              />
            </details>
          ))}
          <details>
            <summary>Unresolved sites · {g.unresolved.length}</summary>
            <List
              items={g.unresolved}
              render={(s) => (
                <button className="row text-left" onClick={() => go(s.at)}>
                  {s.at.path}:{s.at.line} · {s.rule} · {s.detail}
                </button>
              )}
            />
          </details>
        </section>
        <section className="box stack min-w-0 break-all">
          <h3>{selected.label}</h3>
          <button className="jump text-left" onClick={() => go(selected.at)}>
            Open source · {selected.at.path}:{selected.at.line}
          </button>
          <p>
            {selected.incoming} incoming · {selected.outgoing} outgoing
          </p>
          <div className="bar">
            <select
              className="pill"
              aria-label="Direction"
              value={q.direction}
              onChange={(e) => update({ direction: e.target.value === "in" ? "in" : "out" })}
            >
              <option value="out">Dependencies</option>
              <option value="in">Dependents</option>
            </select>
            <select
              className="pill"
              aria-label="Traversal depth"
              value={q.depth}
              onChange={(e) => update({ depth: Number(e.target.value) })}
            >
              <option value="1">Direct</option>
              <option value="2">Two hops</option>
              <option value="Infinity">Transitive</option>
            </select>
            <select
              className="pill"
              aria-label="Evidence layer"
              value={q.layer ?? ""}
              onChange={(e) => update({ layer: (e.target.value as Layer) || undefined })}
            >
              <option value="">All evidence</option>
              {["runtime", "type", "structure", "inferred"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <select
              className="pill"
              aria-label="Relationship"
              value={q.type ?? ""}
              onChange={(e) => update({ type: (e.target.value as Relation) || undefined })}
            >
              <option value="">All relationships</option>
              {types.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          {error ? (
            <p role="alert">Query worker unavailable. Reopen the explorer to retry.</p>
          ) : answer ? (
            <>
              <p role="status">
                {answer.rows.length} reachable nodes · {answer.direct.length} direct
                relationships
              </p>
              <List
                items={answer.rows}
                render={(x) => (
                  <button className="row text-left" onClick={() => pick(x.node)}>
                    Path · {g.nodes[x.node]!.label} · {x.depth} hops ·{" "}
                    {g.nodes[x.node]!.at.path}
                  </button>
                )}
              />
              {target !== undefined && (
                <>
                  <h3>Shortest path</h3>
                  <List items={path} render={edge} />
                  <button className="pill" onClick={() => update({ node: target })}>
                    Explore destination
                  </button>
                </>
              )}
              <h3>Direct evidence</h3>
              <List items={answer.direct} render={edge} />
            </>
          ) : (
            <p role="status">Finding dependencies…</p>
          )}
        </section>
      </div>
    </div>
  );
}
