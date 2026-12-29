"use client";
import { useOptions } from "./options";
import { getViewportForBounds } from "@xyflow/react";
import { useCallback, useEffect, useState, useMemo, useRef } from "react";
import { Maximize2, Minimize2, RotateCcw, LocateFixed } from "lucide-react";
import type { Graph } from "@/analysis/graph/build";
import type { Result } from "@/analysis/semantic/model";
import type { Index } from "@/analysis/semantic";
import {
  defaults,
  views,
  vertex,
  type Options,
  type Item,
  type Point,
} from "@/analysis/graph/scene";
import { useAccount } from "@/features/account";
import { Input } from "@/components/ui/fields";
import type { Navigate } from "./semantic";
import { device } from "./device";
import { List } from "./graph-explorer";
import { MapFlow, type Flow } from "./map-flow";
import { card, lines, overlaps, exportMap, drawingBounds } from "./map-art";
import { schema, initial, useLayout, type State } from "./map-state";
import "./imported-map.css";
type Props = {
  saved: boolean;
  result: Result;
  graph: Graph;
  index: Index;
  active: boolean;
  link?: { node: string; completed: number };
  go: Navigate;
  ask?: (node: number) => void;
  impact?: (i: number) => void;
  dependencies: (i: number) => void;
};
export default function ImportedMap(p: Props) {
  const { scope } = useAccount();
  const [loaded, set] = useState<{ state: State; message: string }>();
  const { result, link, saved } = p;
  const { layout } = useOptions();
  useEffect(() => {
    let live = true;
    async function read() {
      const row = saved ? await (await device(scope)).readMap(result) : null;
      const parsed = schema.safeParse(row?.state);
      let state =
        row?.completed === result.completed && parsed.success
          ? parsed.data
          : { ...initial, options: { ...defaults, horizontal: layout === "Horizontal" } };
      let message = "";
      if (link) {
        if (link.completed === result.completed) {
          const group = link.node.startsWith("d");
          state = {
            ...initial,
            options: { ...defaults, view: group ? "Directories" : "All", selected: link.node },
          };
        } else message = "This link belongs to an older analysis. Showing the current graph.";
      }
      if (live) set({ state, message });
    }
    void read().catch(() => {
      if (live) set({ state: initial, message: "Map preferences unavailable." });
    });
    return () => {
      live = false;
    };
  }, [result, scope, saved, link, layout]);
  return loaded ? (
    <Workspace {...p} scope={scope} loaded={loaded} />
  ) : (
    <p role="status">Opening local map…</p>
  );
}
function Workspace({
  graph: g,
  go,
  index,
  active,
  result,
  saved,
  scope,
  dependencies,
  ask,
  impact,
  loaded,
  link,
}: Props & { scope: string; loaded: { state: State; message: string } }) {
  const prefs = useOptions();
  const animate = prefs.motion && !prefs.reduce;
  const [state, update] = useState(loaded.state),
    [message, tell] = useState(loaded.message),
    [list, showList] = useState(false),
    [filters, toggleFilters] = useState(false),
    [labels, setLabels] = useState(prefs.labels ? "Auto" : "Off"),
    [full, fullscreen] = useState(false),
    [term, search] = useState(""),
    [edge, inspect] = useState<number>(),
    [flow, init] = useState<Flow>();
  const root = useRef<HTMLDivElement>(null),
    center = useRef(link?.node ?? ""),
    refit = useRef(!state.viewport);
  useEffect(() => {
    if (active) root.current?.scrollIntoView({ block: "start" });
  }, [active]);
  const o = state.options;
  const { scene, pending, retry } = useLayout(g, o, active);
  const s = useMemo(() => {
    if (!scene) return;
    if (!Object.keys(state.moved).length) return scene;
    const positions = { ...scene.positions },
      routes = { ...scene.routes };
    for (const [id, p] of Object.entries(state.moved)) if (positions[id]) positions[id] = p;
    for (const w of scene.wires)
      if (state.moved[w.from] || state.moved[w.to]) delete routes[w.from + "-" + w.to];
    return { ...scene, positions, routes };
  }, [scene, state.moved]);
  const art = useMemo(() => {
    if (!s) return [];
    const dense = s.wires.length > 16;
    return lines(g, s, o.horizontal, (i) => {
      const wire = s.wires[i]!;
      return (
        labels !== "Off" &&
        (labels === "On" || !dense || wire.path || wire.distance === 1 || i === edge)
      );
    });
  }, [s, g, o.horizontal, labels, edge]);
  const bounds = useMemo(() => (s?.items.length ? drawingBounds(s, art) : undefined), [s, art]);
  const fit = useCallback(() => {
    const el = root.current?.querySelector(".flow-wrap");
    if (bounds && flow && el?.clientWidth && el.clientHeight)
      void flow.setViewport(
        getViewportForBounds(bounds, el.clientWidth, el.clientHeight, 0.025, 1.18, 0.08),
      );
  }, [bounds, flow]);
  const selected = s?.items.find((m) => m.id === o.selected);
  const node = selected && !selected.dir ? g.nodes[selected.members[0]!] : undefined;
  const symbol = node && index.getSymbolById(node.key);
  const kinds = useMemo(() => [...new Set(g.nodes.map((n) => n.kind))].sort(), [g]);
  const types = useMemo(() => [...new Set(g.edges.map((e) => e.type))].sort(), [g]);
  const query = term.trim().toLowerCase();
  const results = useMemo(
    () =>
      query
        ? g.nodes.flatMap((n, i) =>
            (n.label + " " + n.at.path).toLowerCase().includes(query) ? [{ n, i }] : [],
          )
        : [],
    [g, query],
  );
  const related = useMemo(() => {
    const members = new Set(selected?.members);
    if (edge !== undefined && s?.wires[edge]) return s.wires[edge]!.ids;
    return selected
      ? g.edges.flatMap((e, i) => (members.has(e.from) || members.has(e.to) ? [i] : []))
      : [];
  }, [selected, edge, s, g]);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => {
      void device(scope)
        .then((db) => db.saveMap(result, state))
        .catch(() => tell("Unable to save map settings."));
    }, 200);
    return () => clearTimeout(timer);
  }, [scope, saved, result, state]);
  useEffect(() => {
    if (!full) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") fullscreen(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [full]);
  useEffect(() => {
    if (!active || !flow || pending || !s?.items.length || list) return;
    const frame = requestAnimationFrame(() => {
      const p = s.positions[center.current];
      if (p) {
        void flow.setCenter(p.x + 118, p.y + 32, {
          zoom: 1.05,
          duration:
            animate && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 180 : 0,
        });
        center.current = "";
        refit.current = false;
      } else if (refit.current) {
        refit.current = false;
        fit();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [flow, s, active, pending, list, fit, animate]);
  function change(patch: Partial<Options>, layout = false) {
    tell("");
    inspect(undefined);
    if (layout) refit.current = true;
    update((old) => ({
      ...old,
      ...(layout ? { moved: {}, viewport: undefined } : {}),
      options: { ...old.options, ...patch },
    }));
  }
  function select(id: string) {
    change({ selected: id, target: "" }, o.focus);
  }
  function reveal(i: number) {
    const id = vertex(i);
    center.current = id;
    search("");
    if (s?.items.some((m) => m.id === id)) {
      select(id);
      return;
    }
    change({ ...defaults, view: "All", horizontal: o.horizontal, selected: id }, true);
  }
  function expand(id: string) {
    const open = o.expanded.includes(id);
    change(
      {
        expanded: open ? o.expanded.filter((k) => k !== id) : [...o.expanded, id],
        selected:
          id === o.selected && id.startsWith("d")
            ? vertex(s?.path?.length ? g.edges[s.path[0]!]!.from : selected!.members[0]!)
            : o.selected,
        target:
          id === o.target && s?.path?.length ? vertex(g.edges[s.path.at(-1)!]!.to) : o.target,
      },
      true,
    );
  }
  function move(id: string, p: Point) {
    if (
      !s ||
      s.items.some(
        (m) =>
          m.id !== id &&
          overlaps({ ...s.positions[m.id]!, w: 236, h: 64 }, { ...p, w: 236, h: 64 }),
      )
    )
      return;
    update((old) => ({ ...old, moved: { ...old.moved, [id]: p } }));
  }
  function leave(fn: () => void) {
    fullscreen(false);
    fn();
  }
  async function copy() {
    try {
      const db = await device(scope),
        token = await db.saveMap(result, state);
      const url = location.origin + "/workspace/repositories#map=" + token + "." + o.selected;
      await navigator.clipboard.writeText(url);
      tell("Local link copied. Open in this profile and account.");
    } catch {
      tell("Could not copy the local link. Check clipboard and storage permissions.");
    }
  }
  function itemRow(m: Item) {
    const { name, kind } = card(g, m);
    return (
      <button
        className="row text-left"
        aria-pressed={o.selected === m.id}
        onClick={() => select(m.id)}
      >
        <span className="min-w-0">
          {name} · {kind}
          <small className="block text-muted-foreground">
            {m.dir ? m.members.length + " files" : g.nodes[m.members[0]!]!.at.path}
          </small>
        </span>
        {m.cycle ? " · Cycle" : ""}
      </button>
    );
  }
  useEffect(() => {
    const el = root.current?.querySelector(".flow-wrap");
    if (!active || !el || !flow) return;
    let previous = el.clientWidth;
    const resize = new ResizeObserver(() => {
      if (!el.clientWidth || el.clientWidth === previous) return;
      previous = el.clientWidth;
      const p = flow.getNode(o.selected)?.position;
      if (p)
        void flow.setCenter(p.x + 118, p.y + 32, { zoom: Math.min(1.1, el.clientWidth / 268) });
      else fit();
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, [flow, active, o.selected, list, fit]);
  if (!active) return null;

  return (
    <div
      ref={root}
      data-filters={filters}
      className={"import-map stack" + (full ? " map-full" : "")}
    >
      <div className="bar spread">
        <h2>Architecture map</h2>
        <button
          className="pill mobile-map-toggle"
          aria-expanded={filters}
          onClick={() => toggleFilters(!filters)}
        >
          {filters ? "Hide filters" : "Filters"}
        </button>
        <div className="bar">
          <button
            className="pill"
            aria-pressed={list}
            onClick={() => {
              refit.current = true;
              showList(!list);
            }}
          >
            {list ? "Canvas view" : "List view"}
          </button>
          <button
            className="pill"
            onClick={() => {
              refit.current = true;
              inspect(undefined);
              search("");
              setLabels(prefs.labels ? "Auto" : "Off");
              update({
                ...initial,
                options: { ...defaults, horizontal: prefs.layout === "Horizontal" },
              });
            }}
          >
            <RotateCcw size={14} /> Reset map
          </button>
          <button
            className="pill"
            aria-label={full ? "Exit fullscreen" : "Fullscreen"}
            onClick={() => fullscreen(!full)}
          >
            {full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>
      <div className="bar map-toolbar">
        <select
          className="pill mobile-map-toggle"
          aria-label="Graph view"
          value={o.view}
          onChange={(event) =>
            change(
              {
                ...defaults,
                view: views.find((v) => v === event.target.value) ?? defaults.view,
                horizontal: o.horizontal,
              },
              true,
            )
          }
        >
          {views.map((view) => (
            <option key={view}>{view}</option>
          ))}
        </select>
        <div className="seg">
          {views.map((view) => (
            <button
              key={view}
              aria-pressed={o.view === view}
              onClick={() => change({ ...defaults, view, horizontal: o.horizontal }, true)}
            >
              {view}
            </button>
          ))}
        </div>
        <select
          aria-label="Map layout"
          className="pill"
          value={o.horizontal ? "Horizontal" : "Vertical"}
          onChange={(e) => change({ horizontal: e.target.value === "Horizontal" }, true)}
        >
          <option>Horizontal</option>
          <option>Vertical</option>
        </select>
        <div className="map-advanced">
          <select
            aria-label="Map node type"
            className="pill"
            value={o.kind}
            onChange={(e) => change({ kind: e.target.value, selected: "", target: "" }, true)}
          >
            <option value="">All node types</option>
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <select
            aria-label="Map relationship"
            className="pill"
            value={o.relation}
            onChange={(e) => change({ relation: e.target.value }, true)}
          >
            <option value="">All relationships</option>
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="bar map-toolbar">
        <Input
          aria-label="Search map"
          placeholder="Find a file, function or API…"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
        <div className="map-advanced">
          <select
            className="pill"
            aria-label="Highlight direction"
            value={o.direction}
            onChange={(e) => change({ direction: e.target.value as Options["direction"] })}
          >
            <option value="both">Both directions</option>
            <option value="out">Outgoing</option>
            <option value="in">Incoming</option>
          </select>
          <select
            className="pill"
            aria-label="Map depth"
            value={o.depth}
            onChange={(e) => change({ depth: Number(e.target.value) })}
          >
            {[1, 2, 3, 4, 5, 8, 12].map((n) => (
              <option key={n} value={n}>
                {n} hop{n === 1 ? "" : "s"}
              </option>
            ))}
          </select>
          <button
            className="pill"
            aria-pressed={o.cycles}
            onClick={() =>
              change(
                {
                  cycles: !o.cycles,
                  view: o.cycles ? "Architecture" : "All",
                  selected: "",
                  target: "",
                  relation: "",
                  kind: "",
                },
                true,
              )
            }
          >
            Cycles
          </button>
          <button
            className="pill"
            aria-pressed={o.focus}
            disabled={!selected && !o.focus}
            onClick={() => change({ focus: !o.focus }, true)}
          >
            Focus mode
          </button>
          <label>
            <input
              type="checkbox"
              checked={state.dim}
              onChange={() => update({ ...state, dim: !state.dim })}
            />{" "}
            Dim unrelated
          </label>
          <label className="bar">
            Labels
            <select
              aria-label="Edge labels"
              className="pill"
              value={labels}
              onChange={(e) => setLabels(e.target.value)}
            >
              <option>Auto</option>
              <option>On</option>
              <option>Off</option>
            </select>
          </label>
          {(!!s?.isolated || o.connected) && (
            <button
              className="pill"
              aria-pressed={!!o.connected}
              onClick={() =>
                change(
                  { connected: !o.connected, selected: "", target: "", focus: false },
                  true,
                )
              }
            >
              {o.connected ? "Show isolated" : "Hide isolated"} ({s?.isolated ?? 0})
            </button>
          )}
        </div>
        {o.selected && (
          <button
            className="pill"
            onClick={() => change({ selected: "", target: "", focus: false }, o.focus)}
          >
            Clear selection
          </button>
        )}
      </div>
      {term && (
        <div className="box">
          <p>{results.length} matches across this snapshot</p>
          <List
            items={results}
            render={({ i, n }) => (
              <div className="bar">
                <button className="row text-left" onClick={() => reveal(i)}>
                  {n.label} · {n.kind} · {n.at.path}
                </button>
                {node && o.selected !== vertex(i) && (
                  <button
                    className="pill"
                    onClick={() => {
                      search("");
                      change(
                        {
                          ...defaults,
                          view: "All",
                          horizontal: o.horizontal,
                          selected: o.selected,
                          target: vertex(i),
                          focus: true,
                        },
                        true,
                      );
                    }}
                  >
                    Trace path to {n.label}
                  </button>
                )}
              </div>
            )}
          />
        </div>
      )}
      {o.expanded.length > 0 && (
        <div className="bar">
          {o.expanded.map((id) => {
            const n = g.nodes[Number(id.slice(1))];
            return (
              n && (
                <button key={id} className="pill" onClick={() => expand(id)}>
                  Collapse{" "}
                  {id.startsWith("d")
                    ? n.at.path.split("/").slice(0, -1).join("/") || "(root)"
                    : n.label}
                </button>
              )
            );
          })}
        </div>
      )}
      <div className="bar spread">
        <p role="status">
          {pending
            ? "Arranging graph…"
            : s
              ? s.items.length +
                " of " +
                s.total +
                " nodes · " +
                s.wires.length +
                " of " +
                s.links +
                " links · " +
                result.status
              : "Layout unavailable"}{" "}
          {message}
        </p>
        {s && s.items.length > 0 && (
          <div className="bar map-exports">
            {["PNG", "SVG", "JSON"].map((f) => (
              <button
                key={f}
                className="pill"
                onClick={() =>
                  void exportMap(f, g, s, art, root.current!).catch(() =>
                    tell("Export failed. Try SVG or a smaller view."),
                  )
                }
              >
                {f}
              </button>
            ))}
          </div>
        )}
      </div>
      {!pending && !s && (
        <button className="pill" onClick={retry}>
          Retry layout
        </button>
      )}
      {s && !s.items.length && (
        <p className="box">No matching nodes in this view. Choose All or reset the map.</p>
      )}
      {s && s.items.length > 0 && (
        <div className="map-grid">
          <section className="map-stage">
            {list ? (
              <div className="stack">
                <h3>Visible nodes</h3>
                <List items={s.items} render={itemRow} />
                <h3>Visible relationships</h3>
                <List
                  items={s.wires.map((w, i) => ({ w, i }))}
                  render={({ w, i }) => {
                    const e = g.edges[w.ids[0]!]!;
                    return (
                      <button className="row text-left" onClick={() => inspect(i)}>
                        {g.nodes[e.from]!.label} → {e.type} → {g.nodes[e.to]!.label} · {e.layer}{" "}
                        · {w.ids.length} links
                      </button>
                    );
                  }}
                />
              </div>
            ) : (
              <MapFlow
                g={g}
                s={s}
                o={o}
                art={art}
                init={init}
                select={select}
                move={move}
                save={(v) => update((old) => ({ ...old, viewport: v }))}
                view={state.viewport}
                fit={fit}
                dim={state.dim}
                zoomNode={(id) => {
                  center.current = id;
                  select(id);
                }}
                showEdge={inspect}
              />
            )}
            <div className="bar map-key">
              <span>Source → target</span>
              <span>━ Runtime</span>
              <span>┄ Inferred</span>
              <span>··· Type</span>
              <span>┅ Structure</span>
              <span style={{ color: "var(--node-directory)" }}>Cycle</span>
              <span style={{ color: "var(--primary)" }}>Direct / path</span>
              <span style={{ color: "var(--node-file)" }}>Indirect</span>
            </div>
          </section>
          <aside className="box stack map-inspector">
            <h3>{edge !== undefined ? "Selected relationship" : "Node inspector"}</h3>
            {edge !== undefined ? (
              <button className="pill" onClick={() => inspect(undefined)}>
                Back to nodes
              </button>
            ) : !selected ? (
              <>
                <p>
                  Follow arrows from a source to its target. Select a node for evidence or
                  double-click to zoom in.
                </p>
                {o.view === "Architecture" && s.items.some((m) => m.dir) && (
                  <p>Directories group files. Expand one to inspect individual modules.</p>
                )}
                {labels === "Auto" && s.wires.length > 16 && (
                  <p>
                    Labels appear on direct connections and traced paths. Choose On for all
                    labels that fit.
                  </p>
                )}
                <List items={s.items} render={itemRow} />
              </>
            ) : (
              <>
                <strong>{selected.dir ?? node?.label}</strong>
                {selected.dir && (
                  <>
                    <button className="pill" onClick={() => expand(selected.id)}>
                      Expand directory · {selected.members.length}
                    </button>
                    <List
                      items={selected.members}
                      render={(i) => (
                        <button className="row text-left" onClick={() => reveal(i)}>
                          {g.nodes[i]!.label}
                        </button>
                      )}
                    />
                  </>
                )}
                {node && (
                  <>
                    <p>
                      {node.kind} · {node.at.path}:{node.at.line}
                    </p>
                    <p>
                      {node.incoming} incoming · {node.outgoing} outgoing
                    </p>
                    {symbol && (
                      <>
                        <code>{symbol.signature}</code>
                        <p>
                          {symbol.roles.join(" · ")} {symbol.exported ? "Exported" : "Local"}
                        </p>
                      </>
                    )}
                    <div className="bar">
                      <button className="pill" onClick={() => leave(() => go(node.at, symbol))}>
                        View source
                      </button>
                      <button
                        className="pill"
                        onClick={() => leave(() => dependencies(selected.members[0]!))}
                      >
                        Show dependencies
                      </button>
                      {ask && (
                        <button
                          className="pill"
                          onClick={() => leave(() => ask(selected.members[0]!))}
                        >
                          Ask AI
                        </button>
                      )}
                      {impact && (
                        <button
                          className="pill"
                          onClick={() => leave(() => impact(selected.members[0]!))}
                        >
                          Analyze impact
                        </button>
                      )}
                      {["File", "Test"].includes(node.kind) &&
                        ["Files", "Architecture", "Directories"].includes(o.view) && (
                          <button className="pill" onClick={() => expand(selected.id)}>
                            {o.expanded.includes(selected.id)
                              ? "Collapse module"
                              : "Expand module"}
                          </button>
                        )}
                      {saved && (
                        <button className="pill" onClick={copy}>
                          Copy local link
                        </button>
                      )}
                    </div>
                  </>
                )}
                <button
                  className="pill"
                  onClick={() => {
                    center.current = selected.id;
                    showList(false);
                    change({});
                  }}
                >
                  <LocateFixed size={14} /> Focus node
                </button>
                <label>
                  Shortest path to
                  <select
                    className="pill w-full"
                    aria-label="Shortest path to"
                    value={o.target}
                    onChange={(e) => change({ target: e.target.value })}
                  >
                    <option value="">Choose destination</option>
                    {s.items
                      .filter((m) => m.id !== selected.id)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.dir ?? g.nodes[m.members[0]!]!.label}
                        </option>
                      ))}
                  </select>
                </label>
                {o.target && (
                  <p>
                    {s.path
                      ? "Directed path · " + s.path.length + " hops"
                      : "No directed path in this projection"}
                  </p>
                )}
                {!!s.path?.length && (
                  <List
                    items={s.path}
                    render={(i) => {
                      const e = g.edges[i]!,
                        at = e.sites[0]!.at;
                      return (
                        <button className="row text-left" onClick={() => leave(() => go(at))}>
                          {g.nodes[e.from]!.label} → {e.type} → {g.nodes[e.to]!.label} ·{" "}
                          {at.path}:{at.line}
                        </button>
                      );
                    }}
                  />
                )}
                {o.target && s.items.some((m) => m.dir) && (
                  <p>Grouped hops can use different files within a directory.</p>
                )}
              </>
            )}
            {(selected || edge !== undefined) && (
              <h3>
                {edge !== undefined ? "Link evidence" : "Relationships"} · {related.length}
              </h3>
            )}
            <List
              items={related}
              render={(i) => {
                const e = g.edges[i]!;
                return (
                  <div className="stack">
                    <p>
                      {g.nodes[e.from]!.label} → {e.type} → {g.nodes[e.to]!.label} · {e.layer}
                    </p>
                    <List
                      items={e.sites}
                      render={(site) => (
                        <button
                          className="jump text-left"
                          onClick={() => leave(() => go(site.at))}
                        >
                          {site.at.path}:{site.at.line} · {site.rule}
                        </button>
                      )}
                    />
                  </div>
                );
              }}
            />
          </aside>
        </div>
      )}
    </div>
  );
}
