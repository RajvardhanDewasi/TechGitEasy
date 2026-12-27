import type { Result, Span } from "./semantic/model";
import { field } from "./doc-text";
export type Step = { from: number; to?: number; label: string; at: Span; inferred: boolean };
export function flow(r: Result) {
  const g = r.graph!,
    keys = new Map(g.nodes.map((n, i) => [n.key, i])),
    out = new Map<number, Step[]>();
  function add(step: Step) {
    const a = out.get(step.from) ?? [];
    a.push(step);
    out.set(step.from, a);
  }
  for (const route of r.routes) {
    const from = keys.get("api:" + route.id);
    if (from === undefined) continue;
    route.middlewareSites?.forEach((s, i) =>
      add({
        from,
        to: keys.get(s.target ?? ""),
        label: "Middleware " + (i + 1),
        at: s.at,
        inferred: true,
      }),
    );
    if (!route.target) add({ from, label: "Unresolved handler", at: route.at, inferred: true });
  }
  for (const e of g.edges)
    if (["CALLS", "REQUESTS", "HANDLED_BY", "READS_FROM", "WRITES_TO"].includes(e.type))
      add({
        from: e.from,
        to: e.to,
        label: e.type,
        at: e.sites[0]!.at,
        inferred: e.layer === "inferred",
      });
  for (const c of r.calls)
    if (!c.target && c.owner) {
      const from = keys.get(c.owner);
      if (from !== undefined)
        add({ from, label: "Unresolved call", at: c.at, inferred: false });
    }
  return out;
}
export function sequence(r: Result, root: number, steps: Step[]) {
  const ids = new Set([root]);
  for (const step of steps) if (step.to !== undefined) ids.add(step.to);
  const name = (i: number) =>
    field(r.graph!.nodes[i]!.label)
      .replace(/[^a-zA-Z0-9_ ./-]/g, " ")
      .slice(0, 80)
      .trim() || "Node " + i;
  return [
    "sequenceDiagram",
    "  %% Static paths only",
    ...[...ids].map((i) => "  participant N" + i + " as " + name(i)),
    ...steps.map((x) =>
      x.to === undefined
        ? "  Note over N" + x.from + ": Unresolved target"
        : "  N" +
          x.from +
          (x.inferred ? "-->>" : "->>") +
          "N" +
          x.to +
          ": " +
          (x.inferred ? "Inferred " : "") +
          x.label +
          " L" +
          x.at.line,
    ),
  ].join("\n");
}
