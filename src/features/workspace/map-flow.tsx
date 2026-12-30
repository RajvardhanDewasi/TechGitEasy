import { useOptions } from "./options";
import { GraphScale } from "./graph-scale";
import { memo, useMemo, useState, useEffect, useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  useStore,
  ViewportPortal,
  EdgeLabelRenderer,
  MiniMap,
  Position,
  Handle,
  type Node,
  type NodeProps,
  type Edge,
  type EdgeProps,
  type ReactFlowInstance,
  type Viewport,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Box,
  Monitor,
  Cloud,
  Server,
  Layers,
  ChevronRight,
  Map as MapIcon,
  Tags,
  RotateCcw,
  Scan,
  Braces,
  Database,
  FileCode2,
  FlaskConical,
  FolderTree,
  Waypoints,
} from "lucide-react";
import type { Graph } from "@/analysis/graph/build";
import type { Options, Scene, Point } from "@/analysis/graph/scene";
import { card, tone, short, type Line } from "./map-art";
const icons = {
  directory: FolderTree,
  test: FlaskConical,
  file: FileCode2,
  route: Waypoints,
  database: Database,
  class: Box,
  function: Braces,
};
type Tile = Node<
  {
    kind: string;
    context?: string;
    name: string;
    horizontal: boolean;
    cycle: boolean;
    count: number;
    active: boolean;
    group?: string;
    metric?: number;
    tint?: string;
  },
  "tile"
>;
type Link = Edge<{ line: Line }, "link">;
export type Flow = ReactFlowInstance<Tile, Link>;
const TileCard = memo(function TileCard({ data: d }: NodeProps<Tile>) {
  const color = tone(d.kind),
    Icon = d.group
      ? /Frontend|Pages|Components|Hooks/.test(d.kind)
        ? Monitor
        : /API/.test(d.kind)
          ? Waypoints
          : /Database|Models/.test(d.kind)
            ? Database
            : /External/.test(d.kind)
              ? Cloud
              : /Backend|Controllers|Services|Middleware/.test(d.kind)
                ? Server
                : d.kind === "Tests"
                  ? FlaskConical
                  : Layers
      : icons[color];
  return (
    <div
      className="graph-card"
      data-active={d.active}
      title={[d.name, d.context, d.kind, d.group].filter(Boolean).join(" · ")}
      style={{
        borderColor: d.active ? "var(--primary)" : d.metric !== undefined ? d.tint : undefined,
      }}
    >
      <Handle type="target" position={d.horizontal ? Position.Left : Position.Top} />
      <Icon size={21} style={{ color: d.tint }} />
      <div className="min-w-0">
        <b className="truncate" title={d.name}>
          {short(d.name, 22)}
        </b>
        <small className="block truncate" title={d.context}>
          {d.group ?? d.kind}
          {d.cycle ? " · Cycle" : ""}
        </small>
        {d.context && (
          <span className="arc-path" title={d.context}>
            {short(d.context, 23)}
          </span>
        )}
      </div>
      {d.metric !== undefined ? (
        <span className="arc-degree">{d.metric}</span>
      ) : d.group ? (
        <ChevronRight size={15} />
      ) : null}
      <Handle type="source" position={d.horizontal ? Position.Right : Position.Bottom} />
    </div>
  );
});
function Wire({ data }: EdgeProps<Link>) {
  const l = data!.line,
    color = "var(--" + l.color + ")";
  return (
    <g className="map-wire" data-lit={l.width >= 3}>
      <title>{l.label}</title>
      <path
        className="react-flow__edge-path"
        d={l.path}
        style={{ fill: "none", stroke: color, strokeWidth: l.width, strokeDasharray: l.dash }}
      />
      <polygon points={l.arrow} fill={color} />
      <path d={l.path} strokeWidth="16" stroke="transparent" fill="none" />
      {l.show && (
        <EdgeLabelRenderer>
          <svg
            className="arc-label nodrag nopan"
            width="122"
            height="20"
            style={{
              position: "absolute",
              pointerEvents: "all",
              cursor: "pointer",
              transform: "translate(" + (l.cx - 61) + "px," + (l.cy - 10) + "px)",
            }}
          >
            <g transform="translate(61 10)">
              <rect x="-61" y="-10" width="122" height="20" rx="6" fill="var(--canvas)" />
              <text
                textAnchor="middle"
                y="4"
                fontSize="12"
                fontFamily="var(--font-mono)"
                fill="var(--foreground)"
              >
                {l.label}
              </text>
            </g>
          </svg>
        </EdgeLabelRenderer>
      )}
    </g>
  );
}
const nodeTypes = { tile: TileCard },
  edgeTypes = { link: Wire };
function Percent() {
  const zoom = useStore((s) => Math.round(s.transform[2] * 100));
  return <span className="arc-percent">{zoom}%</span>;
}
function shade(kind: string) {
  return /Frontend|Components|Pages|Hooks/.test(kind)
    ? "#60A5FA"
    : /API/.test(kind)
      ? "#A78BFA"
      : /Database|Models/.test(kind)
        ? "#FBBF24"
        : /Test/.test(kind)
          ? "#FACC15"
          : /External/.test(kind)
            ? "#94A3B8"
            : /Function|Method|Arrow/.test(kind)
              ? "#22D3EE"
              : "#34D399";
}
export function MapFlow({
  heat,
  mini,
  toggleMini,
  toggleLabels,
  reset,
  frames,
  g,
  s,
  o,
  art,
  init,
  select,
  move,
  view,
  save,
  showEdge,
  zoomNode,
  fit,
  dim,
}: {
  heat?: boolean;
  mini?: boolean;
  toggleMini?: () => void;
  toggleLabels?: () => void;
  reset?: () => void;
  frames?: Record<string, { name: string }>;
  g: Graph;
  s: Scene;
  o: Options;
  art: Line[];
  init: (f: Flow) => void;
  select: (id: string) => void;
  move: (id: string, p: Point) => void;
  view?: Viewport;
  save: (v: Viewport) => void;
  showEdge: (i: number) => void;
  zoomNode?: (id: string) => void;
  fit: () => void;
  dim: boolean;
}) {
  const { map: showMap } = useOptions();
  const click = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(click.current), [o.view]);
  const [hover, hovered] = useState("");
  const hot = o.selected || !s.positions[hover] ? "" : hover;
  const neighbors = useMemo(
    () =>
      new Set(
        s.wires.filter((w) => w.from === hot || w.to === hot).flatMap((w) => [w.from, w.to]),
      ),
    [s, hot],
  );
  const max = Math.max(1, ...s.items.map((m) => m.incoming ?? 0));
  const names = useMemo(() => new Map(s.items.map((m) => [m.id, card(g, m).name])), [s, g]);
  const nodes = useMemo<Tile[]>(() => {
    const route = new Set(s.wires.filter((w) => w.path).flatMap((w) => [w.from, w.to]));
    const active = s.items.some((m) => m.id === o.selected);

    return s.items.map((m) => ({
      id: m.id,
      type: "tile",
      width: 236,
      height: 64,
      position: s.positions[m.id]!,
      ariaLabel:
        m.component?.name ??
        m.dir ??
        g.nodes[m.members[0]!]!.label + " · " + g.nodes[m.members[0]!]!.at.path,
      data: {
        ...card(g, m),
        group: m.component
          ? m.component.endpoints
            ? m.component.endpoints + (m.component.endpoints === 1 ? " route" : " routes")
            : m.component.files + (m.component.files === 1 ? " file" : " files")
          : m.dir
            ? "Directory · " + m.members.length + " files"
            : undefined,
        context:
          m.component?.subtitle ||
          m.component?.path ||
          m.dir ||
          (!m.component ? g.nodes[m.members[0]!]!.at.path : undefined),
        metric: heat ? m.incoming : undefined,
        tint: heat
          ? (m.incoming ?? 0) / max > 0.65
            ? "#F87171"
            : (m.incoming ?? 0) / max > 0.3
              ? "#FB923C"
              : "#60A5FA"
          : m.cycle && o.cycles
            ? "#F87171"
            : shade(card(g, m).kind),
        horizontal: o.horizontal,
        cycle: m.cycle,
        count: m.members.length,
        active: m.id === o.selected || m.id === o.target,
      },
      style: {
        opacity:
          dim &&
          (hot
            ? hot !== m.id && !neighbors.has(m.id)
            : active && m.distance === undefined && !route.has(m.id))
            ? 0.6
            : 1,
      },
    }));
  }, [s, g, o, dim, hot, neighbors, heat, max]);
  const edges = useMemo<Link[]>(
    () =>
      s.wires.map((w, i) => ({
        id: String(i),
        type: "link",
        source: w.from,
        target: w.to,
        data: {
          line:
            hot && (w.from === hot || w.to === hot)
              ? { ...art[i]!, color: "primary", width: 3 }
              : art[i]!,
        },
        ariaLabel: names.get(w.from) + " to " + names.get(w.to) + " · " + art[i]!.label,
        style: {
          opacity:
            dim &&
            (hot
              ? w.from !== hot && w.to !== hot
              : o.selected && w.distance === undefined && !w.path)
              ? 0.19
              : !hot && !o.selected && s.arc
                ? 0.68
                : 1,
        },
      })),
    [s, art, dim, o.selected, hot, names],
  );
  return (
    <div
      className="flow-wrap"
      data-testid="import-canvas"
      onKeyDownCapture={(e) => {
        const edge = (e.target as Element).closest(".react-flow__edge");
        if (edge instanceof SVGElement && edge.dataset.id && e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          showEdge(Number(edge.dataset.id));
          return;
        }
        if (e.key !== "Enter" && e.key !== " ") return;
        const n = (e.target as Element).closest(".react-flow__node");
        if (n instanceof HTMLElement && n.dataset.id) {
          e.preventDefault();
          e.stopPropagation();
          if (e.shiftKey && zoomNode) zoomNode(n.dataset.id);
          else select(n.dataset.id);
        }
      }}
    >
      <ReactFlow<Tile, Link>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultViewport={view}
        onInit={init}
        nodesConnectable={false}
        deleteKeyCode={null}
        minZoom={0.025}
        maxZoom={2.5}
        onNodeMouseEnter={(_, n) => hovered(n.id)}
        onNodeMouseLeave={() => hovered("")}
        onEdgeDoubleClick={(_, e) => showEdge(Number(e.id))}
        onNodeClick={(_, n) => {
          clearTimeout(click.current);
          if (!frames || o.selected) select(n.id);
          else click.current = setTimeout(() => select(n.id), 220);
        }}
        onEdgeClick={(_, e) => {
          clearTimeout(click.current);
          showEdge(Number(e.id));
        }}
        onMoveEnd={(_, v) => save(v)}
        onNodesChange={(changes) => {
          for (const c of changes)
            if (c.type === "position" && c.position) move(c.id, c.position);
        }}
        zoomOnDoubleClick={!zoomNode}
        onNodeDoubleClick={(_, n) => {
          clearTimeout(click.current);
          zoomNode?.(n.id);
        }}
      >
        <GraphScale />
        {frames && (
          <ViewportPortal>
            {[...new Set(s.items.map((m) => m.frame))].map((id) => {
              if (!id) return null;
              const ps = s.items.filter((m) => m.frame === id).map((m) => s.positions[m.id]!);
              const x = Math.min(...ps.map((p) => p.x)),
                y = Math.min(...ps.map((p) => p.y));
              return (
                <div
                  key={id}
                  className="arc-frame"
                  style={{
                    left: x - 15,
                    top: y - 33,
                    width: Math.max(...ps.map((p) => p.x)) - x + 266,
                    height: Math.max(...ps.map((p) => p.y)) - y + 112,
                  }}
                >
                  {frames[id]?.name}
                </div>
              );
            })}
          </ViewportPortal>
        )}
        <Background gap={20} size={1.2} color="var(--border)" />
        <Controls showInteractive={false} showFitView={false}>
          <button
            className="react-flow__controls-button react-flow__controls-fitview"
            title="Fit view"
            aria-label="Fit view"
            onClick={() => fit()}
          >
            <Scan size={15} />
          </button>
          {reset && (
            <>
              <Percent />
              <button title="Reset layout" aria-label="Reset layout" onClick={reset}>
                <RotateCcw />
              </button>
              <button title="Toggle minimap" aria-label="Toggle minimap" onClick={toggleMini}>
                <MapIcon />
              </button>
              <button title="Toggle labels" aria-label="Toggle labels" onClick={toggleLabels}>
                <Tags />
              </button>
            </>
          )}
        </Controls>
        {(mini ?? showMap) && (
          <MiniMap
            position="top-right"
            zoomable
            pannable
            nodeColor={(n) => (n.id === o.selected ? "var(--primary)" : "var(--edge)")}
            maskColor="rgba(100,105,110,.27)"
            maskStrokeColor="var(--input)"
            style={{ width: 124, height: 76 }}
          />
        )}
      </ReactFlow>
    </div>
  );
}
