import { useState, useMemo } from "react";
import Link from "next/link";
import { Maximize, Minimize, Download, RotateCcw } from "lucide-react";
import { SearchInput, Select, Checkbox } from "@/components/ui/fields";
import { entity, fileOf, isFunction, type Snapshot } from "@/analysis/sample/repository";
import { trace } from "@/analysis/sample/paths";
import { go } from "./links";
import { useOptions } from "./options";
import { Evidence, Related, download, type ToolProps } from "./tools";
import Canvas from "./canvas";
const modes = ["Architecture", "Files", "Functions", "API relationships", "Test relationships"];
function project(s: Snapshot, mode: string) {
  if (mode === "Files") return s.files.map((f) => f.id);
  if (mode === "Functions") return s.symbols.filter(isFunction).map((n) => n.id);
  if (mode === "API relationships")
    return [
      "route",
      ...trace(s.links, "route", false).map((h) => h.id),
      ...trace(s.links, "route").map((h) => h.id),
    ];
  if (mode === "Test relationships")
    return Array.from(
      new Set(
        s.symbols
          .filter((n) => n.kind === "Test")
          .flatMap((n) => [n.id, ...trace(s.links, n.id, false).map((h) => h.id)]),
      ),
    );
  return s.symbols
    .filter((n) =>
      [
        "ui",
        "route",
        "controller",
        "auth",
        "summary",
        "value",
        "model",
        "position",
        "fee",
        "round",
      ].includes(n.id),
    )
    .map((n) => n.id);
}
export default function Architecture({ s, id }: ToolProps) {
  const options = useOptions();
  const [start] = useState(id);
  const initial =
    entity(s, start).kind === "File"
      ? "Files"
      : project(s, "Architecture").includes(start)
        ? "Architecture"
        : "Functions";
  const [mode, change] = useState(initial),
    [selected, pick] = useState(id),
    [q, search] = useState("");
  const [orientation, orient] = useState(options.layout),
    [labels, label] = useState(options.labels),
    [list, showList] = useState(false);
  const [disabled, disable] = useState<string[]>([]),
    [highlight, light] = useState("None"),
    [radius, limit] = useState(0),
    [full, expand] = useState(false),
    [reset, refresh] = useState(0);
  const group = useMemo(() => project(s, mode), [s, mode]);
  const extra = group.includes(selected) ? "" : selected;
  const base = useMemo(() => (extra ? [...group, extra] : group), [extra, group]);
  const origin = radius ? selected : "";
  const possible = s.links.filter((e) => base.includes(e.from) && base.includes(e.to));
  const { ids, edges } = useMemo(() => {
    const allowed = s.links.filter((e) => !disabled.includes(e.type));
    const related = radius
      ? [
          origin,
          ...[true, false].flatMap((r) => trace(allowed, origin, r, radius).map((h) => h.id)),
        ]
      : base;
    const ids = Array.from(new Set(related));
    return { ids, edges: allowed.filter((e) => ids.includes(e.from) && ids.includes(e.to)) };
  }, [base, s, radius, origin, disabled]);
  const node = entity(s, selected);
  const term = q.trim().toLowerCase();
  const matches = s.nodes
    .filter((n) => (n.name + " " + fileOf(s, n.id).path).toLowerCase().includes(term))
    .sort(
      (a, b) => Number(b.name.toLowerCase() === term) - Number(a.name.toLowerCase() === term),
    );
  function select(key: string) {
    pick(key);
    search("");
    light("Both");
    window.history.replaceState(null, "", go("architecture", key, s));
  }
  function locate(key: string) {
    change(
      entity(s, key).kind === "File"
        ? "Files"
        : project(s, "Architecture").includes(key)
          ? "Architecture"
          : "Functions",
    );
    limit(0);
    disable([]);
    select(key);
    showList(false);
    refresh(reset + 1);
  }
  function switchMode(next: string) {
    const group = project(s, next);
    change(next);
    limit(0);
    disable([]);
    select(
      group.includes(selected) ? selected : group.includes(node.file) ? node.file : group[0]!,
    );
  }
  const incoming = s.links.filter((e) => e.to === selected),
    outgoing = s.links.filter((e) => e.from === selected);
  return (
    <section
      className={full ? "graph-space full-map" : "graph-space"}
      onKeyDown={(e) => {
        if (e.key === "Escape") expand(false);
      }}
    >
      <div className="bar toolstrip">
        <div className="relative">
          <SearchInput
            placeholder="Find node…"
            aria-label="Find node"
            value={q}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches[0]) locate(matches[0].id);
              if (e.key === "Escape") search("");
            }}
            onChange={(e) => search(e.target.value)}
          />
          {q && (
            <div className="float-results box">
              {matches.length
                ? matches.map((n) => (
                    <button className="row" key={n.id} onClick={() => locate(n.id)}>
                      {n.name}
                    </button>
                  ))
                : "No matching node"}
            </div>
          )}
        </div>
        <Select
          aria-label="Graph view"
          value={mode}
          onChange={(e) => switchMode(e.target.value)}
        >
          {modes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
        <Select
          aria-label="Layout"
          value={orientation}
          onChange={(e) => orient(e.target.value)}
        >
          <option>Vertical</option>
          <option>Horizontal</option>
        </Select>
        <button className="pill" aria-pressed={list} onClick={() => showList(!list)}>
          {list ? "Canvas" : "List view"}
        </button>
        <button
          className="pill"
          onClick={() => {
            switchMode(initial);
            select(start);
            light("None");
            refresh(reset + 1);
            orient(options.layout);
            label(options.labels);
          }}
        >
          <RotateCcw size={15} />
          Reset
        </button>
        <button
          className="pill"
          aria-label="Export graph JSON"
          title="Export graph JSON"
          onClick={() =>
            download(
              "graph.json",
              JSON.stringify(
                {
                  sample: "PaperTrade",
                  snapshot: s.revision,
                  nodes: ids.map((x) => entity(s, x)),
                  edges,
                  files: s.files.map(({ path, id }) => ({ path, id })),
                  scope: "Visible sample only",
                },
                null,
                2,
              ),
            )
          }
        >
          <Download size={16} />
        </button>
        <button
          className="pill"
          aria-label={full ? "Exit fullscreen" : "Fullscreen"}
          onClick={() => expand(!full)}
        >
          {full ? <Minimize size={16} /> : <Maximize size={16} />}
        </button>
      </div>
      <div className="graph-grid">
        <section className="graph-stage">
          {list ? (
            <div className="pane">
              {ids.map((x) => (
                <div key={x}>
                  <button
                    className="row"
                    aria-pressed={selected === x}
                    onClick={() => select(x)}
                  >
                    {entity(s, x).name} · {entity(s, x).kind}
                  </button>
                  <Evidence s={s} edges={edges.filter((e) => e.from === x)} />
                </div>
              ))}
            </div>
          ) : (
            <Canvas
              key={
                mode + orientation + reset + disabled.join(".") + ids.slice().sort().join(".")
              }
              s={s}
              ids={ids}
              edges={edges}
              selected={selected}
              select={select}
              horizontal={orientation === "Horizontal"}
              labels={labels}
              highlight={highlight}
              map={options.map}
            />
          )}
          <div className="bar legend">
            <span>
              {ids.length} nodes · {edges.length} links
            </span>
            <span>━━ Resolved</span>
            <span className="text-warning">┄┄ Inferred</span>
            <Checkbox checked={labels} onChange={() => label(!labels)}>
              Labels
            </Checkbox>
          </div>
        </section>
        <aside className="pane stack">
          <p>
            Snapshot {s.revision} / {node.kind}
          </p>
          <h2>{node.name}</h2>
          <code>
            {fileOf(s, selected).path}:{node.line}–{node.end}
          </code>
          <div className="bar">
            <Link className="button" data-variant="primary" href={go("code", selected, s)}>
              View source
            </Link>
            <Link className="pill" href={go("impact", selected, s)}>
              Analyze impact
            </Link>
            <Link className="jump" href={go("dependencies", selected, s)}>
              Show dependencies →
            </Link>
          </div>
          <Select
            aria-label="Highlight direction"
            value={highlight}
            onChange={(e) => light(e.target.value)}
          >
            {["Both", "Incoming", "Outgoing", "None"].map((x) => (
              <option key={x} value={x}>
                Highlight · {x}
              </option>
            ))}
          </Select>
          <div className="bar">
            <button className="pill" onClick={() => limit(radius + 1)}>
              {radius ? "Expand one level" : "Isolate neighbors"}
            </button>
            {radius > 0 && (
              <button className="jump" onClick={() => limit(0)}>
                All nodes
              </button>
            )}
          </div>
          <details>
            <summary>Relationship filters</summary>
            {Array.from(
              new Set(
                [
                  ...possible,
                  ...edges,
                  ...s.links.filter((e) => disabled.includes(e.type)),
                ].map((e) => e.type),
              ),
            ).map((t) => (
              <Checkbox
                key={t}
                checked={!disabled.includes(t)}
                onChange={() =>
                  disable(
                    disabled.includes(t) ? disabled.filter((x) => x !== t) : [...disabled, t],
                  )
                }
              >
                {t}
              </Checkbox>
            ))}
          </details>
          {[incoming, outgoing].map((group, i) => (
            <div key={i}>
              <h3>
                {i ? "Outgoing" : "Incoming"} · {group.length}
              </h3>
              <Evidence s={s} edges={group} />
            </div>
          ))}
          {node.kind === "File" && (
            <div>
              <h3>Declarations</h3>
              {s.symbols
                .filter((x) => x.file === selected)
                .map((x) => (
                  <button key={x.id} className="row" onClick={() => locate(x.id)}>
                    {x.name}
                  </button>
                ))}
            </div>
          )}
          <Related s={s} id={selected} />
        </aside>
      </div>
    </section>
  );
}
