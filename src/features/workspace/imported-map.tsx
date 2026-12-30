"use client";
import { classify } from "@/analysis/graph/architecture";
import { useOptions } from "./options";
import { getViewportForBounds } from "@xyflow/react";
import { useCallback, useEffect, useState, useMemo, useRef } from "react";
import {
  UnfoldVertical,
  FoldVertical,
  PanelLeft,
  PanelRight,
  Presentation,
  Download,
  Maximize2,
  Minimize2,
  RotateCcw,
  LocateFixed,
} from "lucide-react";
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
  name?: string;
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
          ? parsed.data.projection !== 2
            ? {
                ...parsed.data,
                ...initial,
                options: { ...initial.options, horizontal: layout === "Horizontal" },
                viewport: undefined,
              }
            : parsed.data
          : {
              ...initial,
              options: { ...initial.options, horizontal: layout === "Horizontal" },
            };
      let message = "";
      if (link) {
        if (link.completed === result.completed) {
          const group = link.node.startsWith("d");
          state = {
            ...initial,
            savedViews: state.savedViews,
            options: {
              ...defaults,
              limit: 36,
              view: group ? "Directories" : "All",
              selected: link.node,
            },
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
  name = "Repository",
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
    [full, fullscreen] = useState(false),
    [term, search] = useState(""),
    [edge, inspect] = useState<number>(),
    [flow, init] = useState<Flow>();
  const trail = useRef<{ state: State; right: boolean }[]>([]);
  const restore = useRef<State["viewport"]>(undefined);
  const root = useRef<HTMLDivElement>(null),
    center = useRef(link?.node ?? ""),
    refit = useRef(!state.viewport);
  useEffect(() => {
    if (active) root.current?.scrollIntoView({ block: "start" });
  }, [active]);
  const labels = state.labels ?? (prefs.labels ? "Auto" : "Off"),
    mini = state.mini ?? prefs.map,
    heat = state.heat ?? false;
  function setLabels(value: string) {
    update((old) => ({ ...old, labels: value === "Off" || value === "On" ? value : "Auto" }));
  }
  function minimap(value: boolean) {
    update((old) => ({ ...old, mini: value }));
  }
  function heatmap(value: boolean) {
    update((old) => ({ ...old, heat: value }));
  }
  const o = state.options;

  const arch = useMemo(() => classify(g, result), [g, result]);
  const groups = useMemo(() => Object.values(arch.groups), [arch]);
  const [right, panel] = useState(true),
    [present, presentation] = useState(false),
    [label, rename] = useState(""),
    [leftWidth, leftSize] = useState(228),
    [rightWidth, rightSize] = useState(286);
  const [columns, resizeColumns] = useState(4);
  const narrow = columns === 1;
  useEffect(() => {
    const el = root.current;
    if (!active || !el) return;
    const resize = new ResizeObserver(() => {
      const count =
        el.clientWidth < 540 ? 1 : el.clientWidth < 760 ? 2 : el.clientWidth < 1030 ? 3 : 4;
      if (count !== columns) {
        refit.current = true;
        resizeColumns(count);
      }
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, [active, columns]);
  const projection = useMemo(() => ({ ...o, columns }), [o, columns]);
  const { scene, pending, retry } = useLayout(g, projection, active, arch);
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
    const dense = s.wires.length > 12;
    return lines(g, s, o.horizontal, (i) => {
      const wire = s.wires[i]!;
      return (
        labels !== "Off" &&
        (labels === "On" ||
          (wire.ids.length > 1 && o.view === "System" && wire.ids.length >= 5 && !narrow) ||
          !dense ||
          wire.path ||
          wire.distance === 1 ||
          i === edge)
      );
    });
  }, [s, g, o.horizontal, o.view, labels, edge, narrow]);
  const bounds = useMemo(() => (s?.items.length ? drawingBounds(s, art) : undefined), [s, art]);
  const fit = useCallback(
    (readable = false) => {
      const el = root.current?.querySelector(".flow-wrap");
      if (bounds && flow && el?.clientWidth && el.clientHeight)
        void flow.setViewport(viewport(bounds, el.clientWidth, el.clientHeight, readable));
    },
    [bounds, flow],
  );
  const selected = s?.items.find((m) => m.id === o.selected);
  const node =
    selected && !selected.component && !selected.dir
      ? g.nodes[selected.members[0]!]
      : undefined;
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
      ? g.edges.flatMap((e, i) =>
          (
            selected.component
              ? members.has(e.from) !== members.has(e.to)
              : members.has(e.from) || members.has(e.to)
          )
            ? [i]
            : [],
        )
      : [];
  }, [selected, edge, s, g]);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => {
      void device(scope)
        .then((db) => db.saveMap(result, state))
        .catch(() => tell("Unable to save map settings."));
    }, 100);
    return () => clearTimeout(timer);
  }, [scope, saved, result, state]);
  useEffect(() => {
    if (!full) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        fullscreen(false);
        presentation(false);
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [full]);
  useEffect(() => {
    if (!active || !flow || pending || !s?.items.length || list) return;
    const frame = requestAnimationFrame(() => {
      const p = s.positions[center.current];
      if (restore.current) {
        void flow.setViewport(restore.current);
        restore.current = undefined;
        refit.current = false;
      } else if (p) {
        void flow.setCenter(p.x + 118, p.y + 32, {
          zoom: 1.05,
          duration:
            animate && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 180 : 0,
        });
        center.current = "";
        refit.current = false;
      } else if (refit.current) {
        refit.current = false;
        fit(true);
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
      ...(layout
        ? {
            moved:
              patch.horizontal !== undefined || patch.view !== undefined || patch.expanded
                ? {}
                : old.moved,
            viewport: undefined,
          }
        : {}),
      options: { ...old.options, ...patch },
    }));
  }
  function select(id: string) {
    if (narrow) toggleFilters(false);
    panel(true);
    change({ selected: id, target: "" }, o.focus);
  }
  function reveal(i: number) {
    if (narrow) toggleFilters(false);
    const id = vertex(i);
    center.current = id;
    panel(true);
    search("");
    if (s?.items.some((m) => m.id === id)) {
      select(id);
      return;
    }
    change(
      {
        ...defaults,
        branch: undefined,
        leaf: undefined,
        category: "",
        connected: false,
        view: "All",
        limit: 36,
        horizontal: o.horizontal,
        selected: id,
      },
      true,
    );
  }
  function expand(id: string) {
    const open = o.expanded.includes(id);
    if (arch.groups[id]) return drill(id);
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
    presentation(false);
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
            {m.component
              ? m.component.files + " files"
              : m.dir
                ? m.members.length + " files"
                : g.nodes[m.members[0]!]!.at.path}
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
      if (p) void flow.setCenter(p.x + 118, p.y + 32, { zoom: flow.getZoom() });
      else fit(true);
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, [flow, active, o.selected, list, fit, state.viewport]);
  const summary = useMemo(() => {
    if (!selected) return;
    const ids = new Set(selected.members),
      links = new Set<number>();
    let incoming = 0,
      outgoing = 0;
    for (const i of related) {
      const e = g.edges[i]!;
      if (ids.has(e.from) !== ids.has(e.to)) {
        if (ids.has(e.from)) {
          outgoing++;
          links.add(e.to);
        } else {
          incoming++;
          links.add(e.from);
        }
      }
    }
    return {
      incoming,
      outgoing,
      functions: selected.members.filter((i) =>
        ["Method", "Function", "Arrow", "Constructor"].includes(g.nodes[i]!.kind),
      ).length,
      related: [...new Set([...links, ...selected.members])].filter((i) =>
        ["API", "Test"].includes(g.nodes[i]!.kind),
      ),
    };
  }, [selected, related, g]);
  if (!active) return null;
  function mode(view: Options["view"], branch?: string, leaf?: string) {
    if (!branch) trail.current = [];
    search("");
    if (narrow) toggleFilters(false);
    change(
      {
        ...defaults,
        category: "",
        connected: false,
        limit: 36,
        view,
        horizontal: o.horizontal,
        branch,
        leaf,
      },
      true,
    );
  }
  function back(root = false) {
    const entry = root ? trail.current.shift() : trail.current.pop();
    if (root) trail.current = [];
    if (!entry) {
      if (!root && o.leaf) mode("Module", o.branch);
      else mode("System");
      return;
    }
    center.current = "";
    restore.current = entry.state.viewport;
    refit.current = !restore.current;
    inspect(undefined);
    panel(entry.right);
    update({ ...entry.state, savedViews: state.savedViews });
  }
  function drill(id: string) {
    const group = arch.groups[id];
    if (group) {
      if (group.parent && group.endpoints && s?.items.some((item) => item.id === id)) {
        select(id);
        return;
      }
      trail.current.push({
        state: { ...state, viewport: flow?.getViewport() ?? state.viewport },
        right,
      });
      panel(false);
      if (group.parent && group.endpoints) {
        mode("Module", group.parent);
        select(id);
        center.current = id;
      } else if (group.parent) mode("Files", group.parent, id);
      else mode("Module", id);
    } else if (id.startsWith("d")) expand(id);
    else {
      center.current = id;
      select(id);
    }
  }
  function showWire(i: number) {
    panel(true);
    if (narrow) toggleFilters(false);
    inspect(i);
  }
  function resetLayout() {
    refit.current = true;
    update((old) => ({ ...old, moved: {}, viewport: undefined, options: { ...old.options } }));
  }
  function guide(step: number) {
    if (!s?.items.length) return;
    const now = s.items.findIndex((m) => m.id === o.selected);
    const item = s.items[(Math.max(-1, now) + step + s.items.length) % s.items.length]!;
    center.current = item.id;
    select(item.id);
  }
  function resize(side: "left" | "right") {
    const current = side === "left" ? leftWidth : rightWidth,
      set = side === "left" ? leftSize : rightSize;
    const shift = (delta: number) =>
      set(Math.max(208, Math.min(410, current + delta * (side === "left" ? 1 : -1))));
    return (
      <div
        className={"arc-resize " + side}
        role="separator"
        aria-orientation="vertical"
        aria-label={"Resize " + side + " panel"}
        aria-valuenow={current}
        aria-valuemin={208}
        aria-valuemax={410}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            shift(e.key === "ArrowLeft" ? -15 : 15);
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.dataset.start = String(
            e.clientX - current * (side === "left" ? 1 : -1),
          );
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            set(
              Math.max(
                208,
                Math.min(
                  410,
                  (e.clientX - Number(e.currentTarget.dataset.start)) *
                    (side === "left" ? 1 : -1),
                ),
              ),
            );
        }}
      />
    );
  }
  const modes = ["System", "Module", "Detailed"] as const;
  const detail = o.view !== "System" && o.view !== "Module";
  const variants = views.filter((v) => !["System", "Module", "Detailed"].includes(v));
  const component = selected?.component;
  const showInspector = right && (!!selected || edge !== undefined) && !present;
  return (
    <div
      ref={root}
      data-present={present}
      data-narrow={narrow}
      className={"import-map" + (full ? " map-full" : "")}
    >
      {present ? (
        <div className="arc-tools">
          <strong>{name}</strong>
          <span>{selected ? card(g, selected).name : o.view}</span>
          <button onClick={() => guide(-1)}>Previous</button>
          <button onClick={() => guide(1)}>Next</button>
          <button
            onClick={() => {
              presentation(false);
              fullscreen(false);
            }}
          >
            Exit presentation
          </button>
        </div>
      ) : (
        <>
          <div className="arc-tools">
            <button
              title="Navigator and filters"
              aria-label={filters ? "Hide filters" : "Filters"}
              aria-expanded={filters}
              onClick={() => toggleFilters(!filters)}
            >
              <PanelLeft size={17} />
            </button>
            <div className="arc-modes">
              {modes.map((v) => (
                <button
                  key={v}
                  aria-pressed={v === "Detailed" ? detail : o.view === v}
                  onClick={() => mode(v)}
                >
                  {v}
                </button>
              ))}
            </div>
            <select
              aria-label="Graph view"
              className="arc-mobile"
              value={o.view}
              onChange={(e) => mode(e.target.value as Options["view"])}
            >
              {views
                .filter((v) => v !== "Architecture")
                .map((v) => (
                  <option key={v}>{v}</option>
                ))}
            </select>
            <Input
              aria-label="Search map"
              placeholder="Find a file, function or API…"
              value={term}
              onChange={(e) => search(e.target.value)}
            />{" "}
            <select
              aria-label="Map layout"
              className="pill"
              value={o.horizontal ? "Horizontal" : "Vertical"}
              onChange={(e) => change({ horizontal: e.target.value === "Horizontal" }, true)}
            >
              <option>Horizontal</option>
              <option>Vertical</option>
            </select>{" "}
            <button
              className="pill"
              aria-pressed={o.focus}
              disabled={!selected && !o.focus}
              onClick={() => change({ focus: !o.focus }, true)}
            >
              Focus mode
            </button>{" "}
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
            <details className="arc-menu">
              <summary title="Export graph" aria-label="Export">
                <Download size={16} /> Export
              </summary>{" "}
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
            </details>
            <button
              title="Presentation"
              aria-label="Presentation"
              onClick={() => {
                showList(false);
                fullscreen(true);
                presentation(true);
                if (!selected) guide(1);
              }}
            >
              <Presentation size={16} />
            </button>
            <button
              className="pill"
              aria-label={full ? "Exit fullscreen" : "Fullscreen"}
              onClick={() => fullscreen(!full)}
            >
              {full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button
              title="Inspector"
              aria-label="Inspector"
              aria-expanded={showInspector}
              onClick={() => panel(!right)}
              disabled={!selected && edge === undefined}
            >
              <PanelRight size={17} />
            </button>
          </div>
          <div className="arc-crumb">
            {o.branch && <button onClick={() => back()}>← Back</button>}
            <button onClick={() => mode("System")}>{name}</button>
            {o.branch && (
              <>
                <span>/</span>
                <button
                  aria-label="Return to System"
                  onClick={() =>
                    trail.current[0]?.state.options.view === "System"
                      ? back(true)
                      : mode("System")
                  }
                >
                  System
                </button>
              </>
            )}
            {o.branch && (
              <>
                <span>/</span>
                <button
                  onClick={() =>
                    o.leaf && trail.current.at(-1)?.state.options.branch === o.branch
                      ? back()
                      : mode("Module", o.branch)
                  }
                >
                  {arch.groups[o.branch]?.name}
                </button>
              </>
            )}
            {o.leaf && <> / {arch.groups[o.leaf]?.name}</>}
            {o.selected && selected && <> / {card(g, selected).name}</>}
            {o.selected && (
              <button
                className="pill"
                onClick={() => change({ selected: "", target: "", focus: false }, o.focus)}
              >
                Clear selection
              </button>
            )}
            {((component && !(component.parent && component.endpoints)) || selected?.dir) && (
              <button
                className="arc-expand"
                title="Expand selected group"
                aria-label="Expand selected group"
                onClick={() => expand(selected!.id)}
              >
                <UnfoldVertical size={15} />
                Expand
              </button>
            )}
            {!!o.expanded.length && (
              <button
                aria-label="Collapse all groups"
                onClick={() =>
                  change({ expanded: [], selected: "", target: "", focus: false }, true)
                }
              >
                <FoldVertical size={15} />
                Collapse all
              </button>
            )}
            {detail && (
              <div className="arc-variants">
                {variants.map((v) => (
                  <button key={v} aria-pressed={o.view === v} onClick={() => mode(v)}>
                    {v === "Architecture" ? "Files + APIs" : v}
                  </button>
                ))}
              </div>
            )}
          </div>
          {term && (
            <div className="arc-search">
              {groups
                .filter((c) => c.name.toLowerCase().includes(query))
                .slice(0, 6)
                .map((c) => (
                  <button className="row" key={c.id} onClick={() => drill(c.id)}>
                    {c.name} · {c.path || c.category}
                  </button>
                ))}{" "}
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
                                  limit: 36,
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
            </div>
          )}
        </>
      )}
      <div className="arc-work">
        {filters && !present && (
          <div className="arc-side" style={{ width: leftWidth }}>
            <header>
              Navigator
              <button onClick={() => toggleFilters(false)} aria-label="Close navigator">
                ×
              </button>
            </header>
            <select
              aria-label="Component category"
              value={o.category ?? ""}
              onChange={(e) =>
                change(
                  {
                    category: e.target.value,
                    branch: undefined,
                    leaf: undefined,
                    selected: "",
                    target: "",
                  },
                  true,
                )
              }
            >
              <option value="">All categories</option>
              {[...new Set(groups.map((c) => c.category))].sort().map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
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
            </select>{" "}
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
            <label>
              Depth · {o.depth} hops
              <input
                type="range"
                aria-label="Map depth"
                min={1}
                max={12}
                value={o.depth}
                onChange={(e) => change({ depth: Number(e.target.value) }, o.focus)}
              />
            </label>
            <button
              className="pill"
              aria-pressed={o.cycles}
              onClick={() =>
                change(
                  {
                    cycles: !o.cycles,
                    branch: undefined,
                    leaf: undefined,
                    category: "",
                    view: o.cycles ? "System" : "All",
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
            </button>{" "}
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
            <button aria-pressed={heat} onClick={() => heatmap(!heat)}>
              Heatmap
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
                  savedViews: state.savedViews,
                  options: { ...initial.options, horizontal: prefs.layout === "Horizontal" },
                });
              }}
            >
              <RotateCcw size={14} /> Reset map
            </button>
            <h3>Components</h3>
            {groups
              .filter((c) => !c.parent)
              .map((c) => (
                <details key={c.id}>
                  <summary>
                    {c.name} · {c.files}
                  </summary>
                  <button onClick={() => drill(c.id)}>Open {c.name}</button>
                  {groups
                    .filter((m) => m.parent === c.id)
                    .map((m) => (
                      <button key={m.id} title={m.path} onClick={() => drill(m.id)}>
                        {m.name} · {m.endpoints || m.files}
                      </button>
                    ))}
                </details>
              ))}
            {saved && (
              <>
                <h3>Saved views</h3>
                <input
                  placeholder="Name this view"
                  aria-label="View name"
                  value={label}
                  maxLength={50}
                  onChange={(e) => rename(e.target.value)}
                />
                <button
                  disabled={
                    !label.trim() ||
                    (state.savedViews?.length ?? 0) >= 12 ||
                    state.savedViews?.some((v) => v.name === label.trim())
                  }
                  onClick={() => {
                    const snap: Omit<State, "savedViews"> = {
                      projection: 2,
                      options: o,
                      moved: state.moved,
                      viewport: state.viewport,
                      dim: state.dim,
                      labels,
                      heat,
                      mini,
                    };
                    const next = {
                      ...state,
                      savedViews: [
                        ...(state.savedViews ?? []),
                        { name: label.trim(), state: snap },
                      ],
                    };
                    update(next);
                    void device(scope)
                      .then((db) => db.saveMap(result, next))
                      .then(
                        () => tell("View saved locally."),
                        () => tell("Could not save view."),
                      );
                    rename("");
                  }}
                >
                  Save view
                </button>
                {state.savedViews?.map((v) => (
                  <div key={v.name} className="bar">
                    <button
                      onClick={() => {
                        inspect(undefined);
                        refit.current = !v.state.viewport;
                        if (v.state.viewport) void flow?.setViewport(v.state.viewport);
                        trail.current = [];
                        update({ ...v.state, projection: 2, savedViews: state.savedViews });
                      }}
                    >
                      {v.name}
                    </button>
                    <button
                      aria-label={"Remove " + v.name}
                      onClick={() =>
                        update({
                          ...state,
                          savedViews: state.savedViews?.filter((w) => w !== v),
                        })
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
        {filters && !present && resize("left")}
        <section className="map-stage">
          {!pending && !s && (
            <button className="pill" onClick={retry}>
              Retry layout
            </button>
          )}
          {s && !s.items.length && (
            <p className="box">No matching nodes in this view. Choose All or reset the map.</p>
          )}
          {s && s.items.length > 0 && (
            <>
              {" "}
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
                        <button className="row text-left" onClick={() => showWire(i)}>
                          {g.nodes[e.from]!.label} → {e.type} → {g.nodes[e.to]!.label} ·{" "}
                          {w.layers?.join(" + ") ?? e.layer} · {w.ids.length} links
                        </button>
                      );
                    }}
                  />
                </div>
              ) : (
                <MapFlow
                  heat={heat}
                  mini={mini && !present}
                  reset={resetLayout}
                  toggleMini={() => minimap(!mini)}
                  toggleLabels={() => setLabels(labels === "Off" ? "Auto" : "Off")}
                  frames={arch.groups}
                  g={g}
                  s={s}
                  o={o}
                  art={art}
                  init={init}
                  select={select}
                  move={move}
                  save={(v) => update((old) => ({ ...old, viewport: v }))}
                  view={state.viewport}
                  fit={() => fit(false)}
                  dim={state.dim}
                  zoomNode={drill}
                  showEdge={showWire}
                />
              )}
            </>
          )}
          {!present && (
            <div className="arc-foot">
              {" "}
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
              {s && s.total > s.items.length && (
                <button
                  onClick={() => change({ limit: Math.min(300, (o.limit ?? 36) + 36) }, true)}
                  disabled={o.limit === 300}
                >
                  Show more
                </button>
              )}
              {heat ? (
                <span>
                  Incoming links · blue ≤30% · orange ≤65% · red &gt;65% of visible peak
                </span>
              ) : (
                <span>━ Runtime · ┄ Inferred · ··· Type · ┅ Structure</span>
              )}
            </div>
          )}
        </section>
        {showInspector && s && (
          <>
            {resize("right")}
            <aside className="map-inspector arc-side" style={{ width: rightWidth }}>
              <header>
                Inspector
                <button aria-label="Close inspector" onClick={() => panel(false)}>
                  ×
                </button>
              </header>
              <h3>{edge !== undefined ? "Selected relationship" : "Node inspector"}</h3>
              {edge !== undefined ? (
                <button className="pill" onClick={() => inspect(undefined)}>
                  Back to nodes
                </button>
              ) : !selected ? null : (
                <>
                  <strong>{component?.name ?? selected.dir ?? node?.label}</strong>
                  {summary && (
                    <p>
                      {summary.incoming} incoming · {summary.outgoing} outgoing
                    </p>
                  )}
                  {component && (
                    <>
                      <p>
                        {component.category} · {component.files} files · {summary?.functions}{" "}
                        functions
                      </p>
                      {component.path && <code>{component.path}</code>}
                      {component.parent && component.endpoints ? (
                        <details open>
                          <summary>Endpoints · {component.endpoints}</summary>
                          <List
                            items={selected.members.filter((i) => g.nodes[i]!.kind === "API")}
                            render={(i) => (
                              <button
                                className="row text-left"
                                onClick={() => leave(() => go(g.nodes[i]!.at))}
                              >
                                {g.nodes[i]!.label} · line {g.nodes[i]!.at.line}
                              </button>
                            )}
                          />
                        </details>
                      ) : (
                        <button onClick={() => drill(component.id)}>Drill into group</button>
                      )}
                      {component.files === 1 && (
                        <button
                          onClick={() => leave(() => go(g.nodes[selected.members[0]!]!.at))}
                        >
                          View source
                        </button>
                      )}

                      <details open={!component.parent || !component.endpoints}>
                        <summary>Classification evidence</summary>
                        <List items={component.proof} render={(p) => <p>{p}</p>} />
                      </details>
                      <details>
                        <summary>Source members</summary>
                        <List
                          items={selected.members}
                          render={(i) => (
                            <button onClick={() => reveal(i)}>{g.nodes[i]!.label}</button>
                          )}
                        />
                      </details>
                    </>
                  )}
                  {(component?.path || node || selected.dir) && (
                    <button
                      onClick={() =>
                        void navigator.clipboard
                          .writeText(component?.path ?? selected.dir ?? node!.at.path)
                          .then(
                            () => tell("Path copied"),
                            () => tell("Clipboard unavailable"),
                          )
                      }
                    >
                      Copy path
                    </button>
                  )}
                  {!!summary?.related.length && (
                    <details>
                      <summary>Related APIs and tests · {summary.related.length}</summary>
                      <List
                        items={summary.related}
                        render={(i) => (
                          <button onClick={() => reveal(i)}>{g.nodes[i]!.label}</button>
                        )}
                      />
                    </details>
                  )}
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
                        <button
                          className="pill"
                          onClick={() => leave(() => go(node.at, symbol))}
                        >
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
                            {m.component?.name ?? m.dir ?? g.nodes[m.members[0]!]!.label}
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
                  {o.target && s.items.some((m) => m.component || m.dir) && (
                    <p>Grouped hops can use different files within a group.</p>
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
          </>
        )}
      </div>
      {!present && o.expanded.length > 0 && (
        <div className="arc-crumb">
          {o.expanded.map((id) => (
            <button key={id} onClick={() => expand(id)}>
              Collapse {arch.groups[id]?.name ?? g.nodes[Number(id.slice(1))]?.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function viewport(
  bounds: { x: number; y: number; width: number; height: number },
  w: number,
  h: number,
  readable: boolean,
) {
  const v = getViewportForBounds(bounds, w, h, 0.025, 1.12, 0.08);
  if (!readable || v.zoom >= 0.83) return v;
  const zoom = w < 480 ? Math.min(1, (w - 52) / 236) : 0.83;
  return {
    zoom,
    x:
      w < 480
        ? (w - 236 * zoom) / 2
        : Math.max(24, (w - (bounds.width + bounds.x * 2) * zoom) / 2),
    y: Math.max(w > 600 ? 100 : 48, (h - (bounds.height + bounds.y * 2) * zoom) / 2),
  };
}
