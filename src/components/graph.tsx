import {
  Folder,
  FileCode2,
  SquareFunction,
  Box,
  Waypoints,
  Database,
  Package,
  FlaskConical,
} from "lucide-react";
import { useId } from "react";
import { Relationship } from "./ui/developer";
const symbols = {
  directory: Folder,
  file: FileCode2,
  function: SquareFunction,
  class: Box,
  route: Waypoints,
  database: Database,
  external: Package,
  test: FlaskConical,
};
export type NodeKind = keyof typeof symbols;
export type NodeState =
  | "Default"
  | "Hovered"
  | "Selected"
  | "Direct"
  | "Indirect"
  | "Changed"
  | "Unresolved"
  | "Inferred"
  | "Inactive";
export function GraphNode({
  kind,
  name,
  state = "Default",
}: {
  kind: NodeKind;
  name: string;
  state?: NodeState;
}) {
  const Icon = symbols[kind];
  return (
    <span className="graph-node" data-state={state}>
      <Icon size={17} color={`var(--node-${kind})`} aria-hidden />
      <span>
        <small>
          {kind === "route" ? "API endpoint" : kind} {state !== "Default" && `· ${state}`}
        </small>
        <code>{name}</code>
      </span>
    </span>
  );
}
const patterns = {
  import: "none",
  call: "2 3",
  request: "8 5",
  data: "12 3 2 3",
  coverage: "4 3",
  path: "none",
};
export function GraphEdge({ kind, label }: { kind: keyof typeof patterns; label: string }) {
  const id = useId();
  return (
    <span className="graph-edge">
      <svg viewBox="0 0 105 16" stroke={`var(--edge-${kind})`} aria-hidden>
        <defs>
          <marker id={id} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M1 1 5 3 1 5" fill="none" strokeWidth="1" />
          </marker>
        </defs>
        <path
          d="M2 8H99"
          strokeDasharray={patterns[kind]}
          strokeWidth={kind === "path" ? 3 : 1.6}
          markerEnd={`url(#${id})`}
        />
      </svg>
      <Relationship>{label}</Relationship>
    </span>
  );
}
