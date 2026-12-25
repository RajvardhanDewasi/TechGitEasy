import type { Change, Revision } from "./compare";
import type { Settings, Trace } from "./trace";
import type { Result } from "../semantic/model";
import { z } from "zod";
import { priorities } from "./trace";
export type Request = {
  id: string;
  changes?: Change[];
  head: Revision;
  base?: Revision;
  options: Settings;
};
export type Report = { changes: Change[]; before?: Trace; after: Trace; duration: number };
export type Reply =
  { id: string; type: "done"; report: Report } | { id: string; type: "failed" };
export function cacheKey(head: Result, base: Result | undefined, o: Settings) {
  const stamp = (r: Result) => [
    r.snapshot,
    r.manifest,
    r.completed,
    r.version,
    r.graph?.version,
    r.mode,
  ];
  return JSON.stringify([
    "impact-1",
    stamp(head),
    base && stamp(base),
    o.depth,
    o.change,
    o.node,
  ]);
}
const id = z.int().nonnegative(),
  str = z.string(),
  flag = z.boolean(),
  priority = z.enum(priorities);
const trace = z.object({
  seeds: id.array(),
  operations: id.array(),
  warnings: str.array(),
  partial: flag,
  tests: str.array(),
  priority,
  reason: str,
  rows: z.array(
    z.object({
      node: id,
      seed: id,
      path: id.array().min(1).max(12),
      test: flag,
      component: flag,
      priority,
      reason: str,
      layer: z.enum(["Runtime", "Inferred", "Type only", "File import", "Type import"]),
    }),
  ),
});
const optional = str.optional();
const schema = z.object({
  duration: z.number().nonnegative(),
  after: trace,
  before: trace.optional(),
  changes: z.array(
    z.object({
      scope: z.enum(["File", "Declaration"]),
      kind: z.enum(["Added", "Deleted", "Renamed", "Modified"]),
      detail: z.enum([
        "Signature",
        "Implementation",
        "Comment only",
        "Formatting",
        "Module",
        "Contents",
        "Identity",
      ]),
      name: str,
      old: optional,
      next: optional,
      before: optional,
      after: optional,
      ambiguous: flag.optional(),
    }),
  ),
});
export function readReport(raw: unknown, head: Result, base?: Result): Report | undefined {
  const data = schema.safeParse(raw).data;
  function valid(t: Trace, r: Result) {
    const g = r.graph!;
    return (
      t.seeds.every((i) => !!g.nodes[i]) &&
      t.operations.every((i) => !!g.edges[i]) &&
      t.rows.every((row) => {
        let node = row.seed;
        for (const id of row.path) {
          const e = g.edges[id];
          if (e?.to !== node) return false;
          node = e.from;
        }
        return node === row.node;
      })
    );
  }
  if (
    data &&
    valid(data.after, head) &&
    (base ? data.before && valid(data.before, base) : !data.before)
  )
    return data;
}
