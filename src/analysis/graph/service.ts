import type { Graph, Layer, Relation, Edge } from "./build";
import { network, components, type Direction } from "./network";
export type Filter = { layer?: Layer; type?: Relation };
export type Query = Filter & { node: number; direction: Direction; depth: number };
export type Topology = { size: number; edges: Pick<Edge, "from" | "to" | "type" | "layer">[] };
export function topology(g: Graph): Topology {
  return {
    size: g.nodes.length,
    edges: g.edges.map(({ from, to, type, layer }) => ({ from, to, type, layer })),
  };
}
export function projection(data: Topology, filter: Filter = {}) {
  return network(
    data.size,
    data.edges,
    (e) =>
      (!filter.type || filter.type === e.type) && (!filter.layer || filter.layer === e.layer),
  );
}
export function service(g: Graph, filter: Filter = {}) {
  const graph = projection({ size: g.nodes.length, edges: g.edges }, filter);
  const byKey = new Map(g.nodes.map((n, i) => [n.key, i]));
  return {
    ...graph,
    lookup: (key: string) => byKey.get(key),
    statistics: g.stats,
    components: () => components(graph),
    neighborhoodView: (id: number, depth = 1) => {
      const part = graph.neighborhood(id, depth);
      return {
        snapshot: g.snapshot,
        nodes: part.nodes.map((i) => ({ id: i, ...g.nodes[i]! })),
        edges: part.edges.map((i) => ({ id: i, ...g.edges[i]! })),
      };
    },
  };
}
export function createQuery(data: Topology) {
  let last: Filter | undefined;
  let cached: ReturnType<typeof projection> | undefined;
  return (q: Query) => {
    if (!cached || q.layer !== last?.layer || q.type !== last?.type) {
      cached = projection(data, q);
      last = q;
    }
    const g = cached;
    return {
      rows: g.walk(q.node, q.direction, q.depth).slice(1),
      direct: g.adjacent(q.node, q.direction),
    };
  };
}
export type Answer = ReturnType<ReturnType<typeof createQuery>>;
export type Request =
  { type: "init"; data: Topology } | { type: "query"; id: number; q: Query };
export type Response = { id: number; answer: Answer };
