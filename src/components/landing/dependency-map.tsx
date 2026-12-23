"use client";
import { useId, useState, type CSSProperties } from "react";
import {
  Atom,
  Waypoints,
  Database,
  FlaskConical,
  FunctionSquare,
  RotateCcw,
  Network,
  List,
  ChevronDown,
} from "lucide-react";
import { components, ids, edges, type Id } from "./sample";
import { traceSample, neighbors } from "./traversal";
import { wide, narrow, widePaths, narrowPaths } from "./map-layout";

export function NodeIcon({ id }: { id: Id }) {
  const Icon =
    id === "ui"
      ? Atom
      : id === "model"
        ? Database
        : id === "value"
          ? FunctionSquare
          : id === "route"
            ? Waypoints
            : components[id].kind === "Test file"
              ? FlaskConical
              : null;
  return Icon ? (
    <Icon aria-hidden className={`glyph glyph-${id}`} />
  ) : (
    <span className="ts-glyph" aria-hidden>
      TS
    </span>
  );
}
type Props = { selected: Id | null; onSelect: (id: Id | null) => void; guided?: boolean };

export function DependencyMap({ selected, onSelect, guided = false }: Props) {
  const marker = useId();
  const [interacted, interrupt] = useState(false);
  const [list, showList] = useState(false);
  const [hover, highlight] = useState<Id | null>(null);
  const impact = selected ? traceSample(selected) : null;
  const adjacent = hover ? neighbors(hover) : null;
  function state(id: Id) {
    if (adjacent && !adjacent.has(id)) return "faded";
    if (hover === id) return "hover";
    if (adjacent) return "direct";
    if (selected === id) return "selected";
    if (!impact) return "normal";
    if (impact.inferred.includes(id)) return "inferred";
    if (impact.direct.includes(id)) return "direct";
    if (impact.evidence.has(id)) return "indirect";
    return "muted";
  }
  function choose(id: Id) {
    interrupt(true);
    highlight(null);
    onSelect(id);
  }
  return (
    <div
      className="dependency-map"
      data-guide={guided && !interacted}
      onPointerDown={() => interrupt(true)}
      onFocus={() => interrupt(true)}
    >
      <div className="map-tools">
        <span>
          <Network size={15} />
          Interactive sample <b>· PaperTrade</b>
        </span>
        <button onClick={() => showList(!list)}>
          {list ? <Network /> : <List />}
          {list ? "Graph" : "List"}
        </button>
        <button
          onClick={() => {
            onSelect(null);
            showList(false);
            highlight(null);
          }}
        >
          <RotateCcw />
          Reset<span> view</span>
        </button>
      </div>
      {list ? (
        <ul className="map-list">
          {ids.map((id) => (
            <li key={id}>
              <button aria-pressed={id === selected} onClick={() => choose(id)}>
                <NodeIcon id={id} />
                {components[id].name}
              </button>
              <span>
                {edges
                  .filter((edge) => edge.from === id)
                  .map((edge) => (
                    <span key={edge.to}>
                      Uses {components[edge.to].name}
                      {edge.inferred ? " (inferred)" : ""}.{" "}
                    </span>
                  ))}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="diagram" role="group" aria-label="PaperTrade dependency graph">
          {([widePaths, narrowPaths] as const).map((paths, i) => (
            <svg
              key={i}
              viewBox={i ? "0 0 360 432" : "0 0 700 444"}
              className={i ? "compact-wires" : "wide-wires"}
              fill="none"
              aria-hidden
            >
              <defs>
                <marker
                  id={marker + i}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerUnits="userSpaceOnUse"
                  markerWidth="9"
                  markerHeight="9"
                  orient="auto"
                >
                  <path d="M1 1 9 5 1 9" stroke="context-stroke" strokeWidth="1.5" />
                </marker>
              </defs>
              {edges.map(({ from, to, inferred }) => {
                const active = hover
                  ? from === hover || to === hover
                  : impact?.evidence.get(from)?.to === to;
                const path = paths[from + "-" + to];
                return (
                  <g
                    key={from + to}
                    className="wire"
                    data-lit={!!active}
                    data-inferred={inferred}
                    data-depth={impact?.distance.get(from)}
                  >
                    <path d={path} markerEnd={`url(#${marker + i})`} />
                    <circle r="3" cx={path?.split(" ")[0]?.slice(1)} cy={path?.split(" ")[1]} />
                    {active && (
                      <path key={selected} className="wire-pulse" d={path} pathLength={1} />
                    )}
                  </g>
                );
              })}
            </svg>
          ))}
          {ids.map((id, i) => {
            const [x, y, w] = wide[id],
              [mx, my, mw] = narrow[id];
            const info = components[id];
            return (
              <button
                key={id}
                type="button"
                className="map-node"
                data-id={id}
                data-visual={state(id)}
                aria-pressed={selected === id}
                style={
                  {
                    "--x": x / 7 + "%",
                    "--y": y / 4.44 + "%",
                    "--w": w / 7 + "%",
                    "--mx": mx / 3.6 + "%",
                    "--my": my / 4.32 + "%",
                    "--mw": mw / 3.6 + "%",
                    "--i": i,
                  } as CSSProperties
                }
                onClick={() => choose(id)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") {
                    interrupt(true);
                    highlight(id);
                  }
                }}
                onPointerLeave={() => highlight(null)}
                onBlur={() => highlight(null)}
                onKeyDown={(event) => {
                  const direction = ["ArrowDown", "ArrowRight"].includes(event.key)
                    ? 1
                    : ["ArrowUp", "ArrowLeft"].includes(event.key)
                      ? -1
                      : 0;
                  if (direction) {
                    event.preventDefault();
                    event.currentTarget.parentElement
                      ?.querySelectorAll("button")
                      [(i + direction + ids.length) % ids.length]?.focus();
                  }
                }}
              >
                <NodeIcon id={id} />
                {info.name}
              </button>
            );
          })}
        </div>
      )}
      <div className="map-key">
        <span>Selected</span>
        <span>Direct</span>
        <span>Indirect</span>
        <span>Inferred</span>
      </div>
      <div aria-live="polite" className="impact-strip">
        {selected && impact ? (
          <details key={selected}>
            <summary>
              <span className="selection">
                <small>{components[selected].kind}</small>
                {components[selected].name}
              </span>
              <span className="map-totals">
                {(
                  [
                    ["Direct", impact.direct],
                    ["Indirect", impact.indirect],
                    ["Inferred", impact.inferred],
                    ["Tests", impact.tests],
                  ] as const
                ).map(([label, group]) => (
                  <span key={label}>
                    <strong>{group.length}</strong>
                    {label}
                  </span>
                ))}
                <ChevronDown size={15} />
              </span>
            </summary>
            <div className="impact-names">
              {(
                [
                  ["Direct", impact.direct],
                  ["Indirect", impact.indirect],
                  ["Inferred", impact.inferred],
                  ["Related tests", impact.tests],
                ] as const
              ).map(([label, group]) => (
                <p key={label}>
                  <b>{label}</b>{" "}
                  {group.map((key) => components[key].name).join(", ") || "None in sample"}
                </p>
              ))}
            </div>
          </details>
        ) : (
          <p>Select a node to trace its dependents.</p>
        )}
      </div>
    </div>
  );
}
export function HeroDependencyGraph() {
  const [selected, select] = useState<Id | null>("value");
  return <DependencyMap selected={selected} onSelect={select} guided />;
}
