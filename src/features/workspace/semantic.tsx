import { useMemo, useState, type ReactNode } from "react";
import type { Result, Span, Declaration } from "@/analysis/semantic/model";
import type { Index } from "@/analysis/semantic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/fields";
import { CopyButton } from "@/components/ui/developer";
export type Navigate = (span: Span, symbol?: Declaration) => void;
export type Semantic = { r: Result; index: Index; go: Navigate };
export function Rows<T>({ items, render }: { items: T[]; render: (row: T) => ReactNode }) {
  const [limit, set] = useState(40);
  return (
    <div className="max-h-72 overflow-auto break-all">
      {!items.length && <p>No matches</p>}
      {items.slice(0, limit).map((item, i) => (
        <div key={i}>{render(item)}</div>
      ))}
      {items.length > limit && (
        <Button variant="outline" onClick={() => set(limit + 40)}>
          Show more · {items.length - limit} remaining
        </Button>
      )}
    </div>
  );
}
export function Summary({
  r,
  index,
  go,
  explore,
  api,
}: Semantic & { explore: () => void; api: () => void }) {
  const unresolved = index.getUnresolvedReferences();
  return (
    <section className="box stack break-words">
      <h2>Semantic analysis · {r.status}</h2>
      <p>
        {r.mode} · {r.version} · {new Date(r.completed).toLocaleString()} · {r.duration} ms
        worker processing
      </p>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {Object.entries(r.stats).map(([key, n]) => (
          <button
            key={key}
            className="box text-left"
            onClick={key === "API routes" ? api : explore}
          >
            <strong className="block text-lg">{n}</strong>
            {key}
          </button>
        ))}
      </div>
      <p>
        Roles overlap declarations. Functions include arrows and callbacks. Import counts use
        bindings. External declarations and standard libraries are unavailable.
      </p>
      <details>
        <summary>Diagnostics · {r.diagnostics.length}</summary>
        <Rows
          items={r.diagnostics}
          render={(d) =>
            d.at ? (
              <button className="row text-left" onClick={() => go(d.at!)}>
                {d.code} · {d.at.path}:{d.at.line} · {d.message}
              </button>
            ) : (
              d.message
            )
          }
        />
      </details>
      <details>
        <summary>Unresolved references · {unresolved.length}</summary>
        <Rows
          items={unresolved}
          render={(x) => (
            <button className="row text-left" onClick={() => go(x.at)}>
              {x.at.path}:{x.at.line} · {x.text} · {x.evidence}
            </button>
          )}
        />
      </details>
    </section>
  );
}
export function Routes({ r, index, go }: Semantic) {
  return (
    <section className="box stack">
      <h2>API Explorer</h2>
      {!r.routes.length ? (
        <p>No supported Express or Next.js routes detected in this snapshot.</p>
      ) : (
        <Rows
          items={r.routes}
          render={(x) => {
            const handler = index.getSymbolById(x.target ?? "");
            return (
              <div className="box stack">
                <strong>
                  {x.method} {x.path ?? "Computed path"} · {x.framework}
                </strong>
                <p>
                  {x.evidence} ·{" "}
                  {x.middleware.length
                    ? "Middleware · " + x.middleware.join(", ")
                    : "No inline middleware identified"}
                </p>
                <button className="jump text-left" onClick={() => go(x.at)}>
                  {x.at.path}:{x.at.line}
                </button>
                {handler ? (
                  <button className="jump text-left" onClick={() => go(handler.at, handler)}>
                    Open handler · {handler.qualified}
                  </button>
                ) : (
                  <p>Handler unresolved · {x.controller}</p>
                )}
              </div>
            );
          }}
        />
      )}
      <details>
        <summary>Request candidates · {r.requests.length}</summary>
        <Rows
          items={r.requests}
          render={(x) => (
            <button className="row text-left" onClick={() => go(x.at)}>
              {x.method} {x.url ?? "Computed URL"} · {x.matches.length} inferred matches ·{" "}
              {x.at.path}:{x.at.line}
            </button>
          )}
        />
      </details>
      <details>
        <summary>Database candidates · {r.operations.length}</summary>
        <Rows
          items={r.operations}
          render={(x) => (
            <button className="row text-left" onClick={() => go(x.at)}>
              {x.action} · {x.model}.{x.operation} · {x.at.path}:{x.at.line}
            </button>
          )}
        />
      </details>
    </section>
  );
}
export function Symbols({
  index,
  go,
  current,
  selected,
}: Semantic & { current: string; selected?: Declaration }) {
  const [outline, narrow] = useState("");
  const [q, search] = useState(""),
    [kind, filter] = useState(""),
    [exported, toggle] = useState(false);
  const matches = useMemo(
    () => index.searchSymbols(q, kind, exported),
    [index, q, kind, exported],
  );
  const row = (s: Declaration) => (
    <button className="row text-left" onClick={() => go(s.at, s)}>
      {s.qualified} · {s.kind} {s.roles.join(" ")} · {s.at.path}:{s.at.line} ·{" "}
      {s.exported ? "Exported" : "Local"} · {index.findReferences(s.id).length} refs
    </button>
  );
  const imports = index.getImportsForFile(current),
    exports = index.getExportsForFile(current),
    calls = index.getCallSites(current);
  return (
    <section className="box stack min-w-0">
      <h2>Symbol explorer</h2>
      <div className="bar">
        <Input
          aria-label="Search symbols"
          placeholder="Symbol or path…"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Symbol kind"
          className="pill"
          value={kind}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All kinds</option>
          {[
            "Function",
            "Class",
            "Method",
            "Interface",
            "Type",
            "Constant",
            "React component",
            "Hook",
            "API handler",
            "Page",
            "Arrow",
            "Constructor",
            "Variable",
            "Parameter",
            "Property",
            "Getter",
            "Setter",
            "Namespace",
            "Enum",
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <label>
          <input
            type="checkbox"
            checked={exported}
            onChange={(e) => toggle(e.target.checked)}
          />{" "}
          Exported only
        </label>
      </div>
      <Rows items={matches} render={row} />
      <h3>File outline · {current}</h3>
      <Input
        aria-label="File symbols"
        placeholder="Outline · Ctrl Shift O"
        value={outline}
        onChange={(e) => narrow(e.target.value)}
      />
      <Rows
        items={index
          .getSymbolsForFile(current)
          .filter(
            (s) =>
              s.kind !== "Parameter" &&
              s.qualified.toLowerCase().includes(outline.toLowerCase()),
          )}
        render={(s) => (
          <div style={{ paddingLeft: s.parent ? 14 : 0 }}>
            {s.parent && <small>↳ {index.getSymbolById(s.parent)?.qualified}</small>}
            {row(s)}
          </div>
        )}
      />
      {(
        [
          ["Imports", imports],
          ["Exports", exports],
          ["Call sites", calls],
        ] as const
      ).map(([heading, items]) => (
        <details key={heading}>
          <summary>
            {heading} · {items.length}
          </summary>
          <Rows<import("@/analysis/semantic/model").Site>
            items={items}
            render={(x) => {
              const def = index.findDefinition(x);
              return (
                <div className="bar">
                  <button className="jump text-left" onClick={() => go(x.at, def)}>
                    L{x.at.line} · {x.text} · {x.status} {x.typeOnly ? "type only" : ""}{" "}
                    {"path" in x ? String(x.path ?? "") : ""}
                  </button>
                  {def && (
                    <button className="pill" onClick={() => go(def.at, def)}>
                      Go to definition · {def.name}
                    </button>
                  )}
                </div>
              );
            }}
          />
        </details>
      ))}
      {selected && (
        <div className="box stack break-all">
          <h3>
            {selected.qualified} · {selected.kind}
          </h3>
          <code>{selected.signature}</code>
          <p>{selected.docs}</p>
          <p>{selected.evidence.join(" · ")}</p>
          <div className="bar">
            <Button variant="outline" onClick={() => go(selected.at, selected)}>
              Open declaration
            </Button>
            <CopyButton label="Copy symbol name" value={selected.name} />
            <CopyButton label="Copy qualified name" value={selected.qualified} />
          </div>
          <details data-references key={selected.id}>
            <summary>Find references · {index.findReferences(selected.id).length}</summary>
            <Rows
              items={index.findReferences(selected.id)}
              render={(x) => (
                <button className="row text-left" onClick={() => go(x.at, selected)}>
                  {x.at.path}:{x.at.line} · {x.kind} · {x.text}
                </button>
              )}
            />
          </details>
        </div>
      )}
    </section>
  );
}
