import { memo, useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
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
  Braces,
  Database,
  FileCode2,
  FlaskConical,
  FolderTree,
  Waypoints,
} from "lucide-react";
import type { Graph } from "@/analysis/graph/build";
import type { Options, Scene, Point } from "@/analysis/graph/scene";
import { card, tone, type Line } from "./map-art";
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
    name: string;
    horizontal: boolean;
    cycle: boolean;
    count: number;
    active: boolean;
  },
  "tile"
>;
type Link = Edge<{ line: Line }, "link">;
export type Flow = ReactFlowInstance<Tile, Link>;
const TileCard = memo(function TileCard({ data: d }: NodeProps<Tile>) {
  const color = tone(d.kind),
    Icon = icons[color];
  return (
    <div
      className="graph-card"
      data-active={d.active}
      style={{ borderColor: d.active ? "var(--primary)" : undefined }}
    >
      <Handle type="target" position={d.horizontal ? Position.Left : Position.Top} />
      <Icon size={21} style={{ color: "var(--node-" + color + ")" }} />
      <div className="min-w-0">
        <small style={{ color: "var(--node-" + color + ")" }}>
          {d.kind}
          {d.count > 1 ? " · " + d.count + " files" : ""}
          {d.cycle ? " · Cycle" : ""}
        </small>
        <b className="truncate" title={d.name}>
          {d.name}
        </b>
      </div>
      <Handle type="source" position={d.horizontal ? Position.Right : Position.Bottom} />
    </div>
  );
});
function Wire({ data }: EdgeProps<Link>) {
  const l = data!.line,
    color = "var(--" + l.color + ")";
  return (
    <g>
      <title>{l.label}</title>
      <path
        className="react-flow__edge-path"
        d={l.path}
        style={{ fill: "none", stroke: color, strokeWidth: l.width, strokeDasharray: l.dash }}
      />
      <polygon points={l.arrow} fill={color} />
      <path d={l.path} strokeWidth="16" stroke="transparent" fill="none" />
      {l.show && (
        <g transform={"translate(" + l.cx + " " + l.cy + ")"}>
          <rect x="-61" y="-10" width="122" height="20" rx="6" fill="var(--canvas)" />
          <text
            textAnchor="middle"
            y="4"
            fontSize="11"
            fontFamily="var(--font-mono)"
            fill={color}
          >
            {l.label}
          </text>
        </g>
      )}
    </g>
  );
}
const nodeTypes = { tile: TileCard },
  edgeTypes = { link: Wire };
export function MapFlow({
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
  fit,
  dim,
}: {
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
  fit: () => void;
  dim: boolean;
}) {
  const nodes = useMemo<Tile[]>(() => {
    const route = new Set(s.wires.filter((w) => w.path).flatMap((w) => [w.from, w.to]));
    const active = s.items.some((m) => m.id === o.selected);
    return s.items.map((m) => ({
      id: m.id,
      type: "tile",
      width: 236,
      height: 64,
      position: s.positions[m.id]!,
      ariaLabel: m.dir ?? g.nodes[m.members[0]!]!.label,
      data: {
        ...card(g, m),
        horizontal: o.horizontal,
        cycle: m.cycle,
        count: m.members.length,
        active: m.id === o.selected || m.id === o.target,
      },
      style: {
        opacity: dim && active && m.distance === undefined && !route.has(m.id) ? 0.38 : 1,
      },
    }));
  }, [s, g, o, dim]);
  const edges = useMemo<Link[]>(
    () =>
      s.wires.map((w, i) => ({
        id: String(i),
        type: "link",
        source: w.from,
        target: w.to,
        data: { line: art[i]! },
        ariaLabel: art[i]!.label,
        style: { opacity: dim && o.selected && w.distance === undefined && !w.path ? 0.28 : 1 },
      })),
    [s, art, dim, o.selected],
  );
  return (
    <div
      className="flow-wrap"
      data-testid="import-canvas"
      onKeyDownCapture={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const n = (e.target as Element).closest(".react-flow__node");
        if (n instanceof HTMLElement && n.dataset.id) {
          e.preventDefault();
          e.stopPropagation();
          select(n.dataset.id);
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
        onNodeClick={(_, n) => select(n.id)}
        onEdgeClick={(_, e) => showEdge(Number(e.id))}
        onMoveEnd={(_, v) => save(v)}
        onNodesChange={(changes) => {
          for (const c of changes)
            if (c.type === "position" && c.position) move(c.id, c.position);
        }}
        onNodeDoubleClick={(_, n) => select(n.id)}
      >
        <Background gap={20} size={1.2} color="var(--border)" />
        <Controls showInteractive={false} onFitView={fit} />
        <MiniMap
          position="top-right"
          zoomable
          pannable
          nodeColor={(n) => (n.id === o.selected ? "var(--primary)" : "var(--edge)")}
          maskColor="rgba(100,105,110,.27)"
          maskStrokeColor="var(--input)"
          style={{ width: 126, height: 82 }}
        />
      </ReactFlow>
    </div>
  );
}
