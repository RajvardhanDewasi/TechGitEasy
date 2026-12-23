import { useMemo, useState, useEffect, useRef, type CSSProperties } from "react";
import { arrange } from "./layout";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  Position,
  Handle,
  type Node,
  type NodeProps,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Braces,
  FlaskConical,
  FileCode2,
  Database,
  Waypoints,
  PanelsTopLeft,
} from "lucide-react";
import { entity, type Snapshot, type Relation } from "@/analysis/sample/repository";
import { useOptions } from "./options";

type Card = Node<
  { name: string; kind: string; horizontal: boolean; active: boolean; dim: boolean },
  "card"
>;
function GraphCard({ data: d }: NodeProps<Card>) {
  const Icon =
    d.kind === "Test"
      ? FlaskConical
      : d.kind === "File"
        ? FileCode2
        : d.kind === "Model"
          ? Database
          : d.kind === "Route"
            ? Waypoints
            : d.kind === "Component"
              ? PanelsTopLeft
              : Braces;
  return (
    <div className="graph-card" data-active={d.active} style={{ opacity: d.dim ? 0.82 : 1 }}>
      <Handle type="target" position={d.horizontal ? Position.Left : Position.Top} />
      <Icon size={20} />
      <div>
        <small>{d.kind}</small>
        <b>{d.name}</b>
      </div>
      <Handle type="source" position={d.horizontal ? Position.Right : Position.Bottom} />
    </div>
  );
}
const nodeTypes = { card: GraphCard };
export type MapProps = {
  s: Snapshot;
  ids: string[];
  edges: Relation[];
  selected: string;
  select: (id: string) => void;
  horizontal?: boolean;
  labels?: boolean;
  highlight?: string;
  map?: boolean;
};
export default function Canvas({
  s,
  ids,
  edges,
  selected,
  select,
  horizontal = false,
  labels = true,
  highlight = "Both",
  map = true,
}: MapProps) {
  const host = useRef<HTMLDivElement>(null);
  const [flow, init] = useState<ReactFlowInstance<Card>>();
  const [moved, move] = useState<Record<string, { x: number; y: number }>>({});
  const { motion, reduce } = useOptions();
  const duration = () =>
    motion && !reduce && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 220
      : 0;
  useEffect(() => {
    if (!host.current || !flow) return;
    const observer = new ResizeObserver(() => {
      void flow.fitView({ padding: 0.16, maxZoom: 1.15 });
    });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [flow]);
  const coords = useMemo(() => arrange(ids, edges, horizontal), [ids, edges, horizontal]);
  const lit = (e: Relation) =>
    highlight === "None" ||
    (highlight !== "Outgoing" && e.to === selected) ||
    (highlight !== "Incoming" && e.from === selected);
  const nodes = ids.map<Card>((id) => {
    const n = entity(s, id);
    return {
      id,
      type: "card",
      width: 236,
      height: 64,
      position: moved[id] ?? coords[id]!,
      ariaLabel: "Inspect " + n.name,
      data: {
        name: n.name,
        kind: n.kind,
        horizontal,
        active: selected === id,
        dim:
          highlight !== "None" &&
          id !== selected &&
          !edges.some((e) => lit(e) && (e.from === id || e.to === id)),
      },
    };
  });
  // Opposing cycle edges share a label. Draw the reverse arrow on the same path.
  const links = edges.flatMap((e) => {
    const both = edges.some((other) => other.from === e.to && other.to === e.from);
    if (both && e.from > e.to) return [];
    const color = e.inferred
      ? "var(--warning)"
      : lit(e) && highlight !== "None"
        ? "var(--primary)"
        : "var(--edge)";
    return [
      {
        id: e.from + "-" + e.to,
        markerStart: both ? { type: MarkerType.ArrowClosed, color } : undefined,
        source: e.from,
        target: e.to,
        type: "default",
        label: labels ? (both ? "↔ " : "") + e.type : undefined,
        labelStyle: { fill: color, fontSize: 11, fontWeight: 600 },
        labelBgStyle: { fill: "var(--canvas)" },
        markerEnd: { type: MarkerType.ArrowClosed, color },
        style: {
          stroke: color,
          strokeWidth: 2,
          strokeDasharray: e.inferred ? "6 4" : undefined,
          opacity: lit(e) ? 1 : 0.82,
        } as CSSProperties,
      },
    ];
  });
  return (
    <div
      className="flow-wrap"
      ref={host}
      onKeyDownCapture={(event) => {
        const el = event.target;
        if (
          (event.key === "Enter" || event.key === " ") &&
          el instanceof HTMLElement &&
          el.matches(".react-flow__node") &&
          el.dataset.id
        ) {
          event.preventDefault();
          event.stopPropagation();
          select(el.dataset.id);
        }
      }}
    >
      <ReactFlow<Card>
        nodes={nodes}
        edges={links}
        nodeTypes={nodeTypes}
        onInit={init}
        nodesConnectable={false}
        fitView
        fitViewOptions={{ padding: 0.12, maxZoom: 1.15 }}
        minZoom={0.09}
        maxZoom={2}
        onNodeClick={(_, n) => select(n.id)}
        onNodeDoubleClick={(_, n) =>
          flow?.setCenter(n.position.x + 118, n.position.y + 32, {
            zoom: 1.1,
            duration: duration(),
          })
        }
        deleteKeyCode={null}
        onNodesChange={(changes) => {
          for (const c of changes)
            if (c.type === "position" && c.position) {
              const pos = c.position;
              move((prev) => ({ ...prev, [c.id]: pos }));
            }
        }}
        attributionPosition="bottom-right"
      >
        <Background gap={18} size={1.2} color="var(--border)" />
        <Controls showInteractive={false} showFitView={false} />
        {map && (
          <MiniMap
            position="top-right"
            maskColor="rgba(100,105,110,.3)"
            maskStrokeColor="var(--input)"
            zoomable
            pannable
            nodeColor={(n) => (n.id === selected ? "#10b981" : "#828694")}
            style={{ width: 122, height: 74 }}
          />
        )}
      </ReactFlow>
      <div className="bar flow-controls">
        <button
          className="pill"
          onClick={() => flow?.fitView({ duration: duration(), padding: 0.12 })}
        >
          Fit view
        </button>
        <button
          className="pill"
          onClick={() => {
            const p = moved[selected] ?? coords[selected];
            if (p) flow?.setCenter(p.x + 118, p.y + 32, { zoom: 1.12, duration: duration() });
          }}
        >
          Focus node
        </button>
      </div>
    </div>
  );
}
