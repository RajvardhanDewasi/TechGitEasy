import { z } from "zod";
import type { Result, Span } from "./semantic/model";
const path = z
  .string()
  .max(200)
  .regex(/^[\w.@/-]+$/)
  .refine((x) => !x.startsWith("/") && !x.includes("..") && !x.includes("//"));
const common = { enabled: z.boolean(), severity: z.enum(["Error", "Warning", "Info"]) };
export const schema = z
  .array(
    z.discriminatedUnion("type", [
      z.strictObject({
        ...common,
        type: z.literal("forbid"),
        from: path,
        to: path,
        types: z.boolean(),
      }),
      z.strictObject({
        ...common,
        type: z.literal("layers"),
        order: z
          .array(path)
          .min(2)
          .max(24)
          .refine((a) => new Set(a).size === a.length),
      }),
      z.strictObject({ ...common, type: z.literal("coupling"), max: z.int().min(0).max(500) }),
      z.strictObject({ ...common, type: z.literal("cycles") }),
    ]),
  )
  .max(40);
export type Rules = z.infer<typeof schema>;
export const examples: Rules = [
  { type: "cycles", severity: "Error", enabled: true },
  { type: "coupling", severity: "Warning", enabled: true, max: 12 },
  {
    type: "forbid",
    from: "src/ui",
    to: "src/db",
    types: false,
    severity: "Error",
    enabled: false,
  },
  {
    type: "layers",
    order: ["src/ui", "src/services", "src/db"],
    severity: "Warning",
    enabled: false,
  },
];
export function checkRules(r: Result, raw: unknown) {
  const rules = schema.parse(raw),
    g = r.graph!;
  const matches = (s: string, prefix: string) =>
    s === prefix || s.startsWith(prefix.endsWith("/") ? prefix : prefix + "/");
  const rows: { severity: string; at: Span; reason: string; id: number }[] = [];
  let count = 0;
  rules.forEach((rule, i) => {
    if (!rule.enabled) return;
    function add(at: Span, reason: string) {
      count++;
      if (rows.length < 2000) rows.push({ severity: rule.severity, at, reason, id: i + 1 });
    }
    if (rule.type === "cycles") {
      for (const f of r.quality!.fixed)
        if (f.rule === "Cycle") add(f.at, "Runtime import cycle · " + f.value + " module(s)");
    } else if (rule.type === "coupling") {
      for (const f of r.quality!.files)
        if (f.coupling > rule.max)
          add(
            g.nodes[f.node]!.at,
            f.coupling + " distinct runtime neighbours exceeds " + rule.max,
          );
    } else {
      for (const e of g.edges) {
        if (
          e.type !== "IMPORTS" ||
          (e.layer !== "runtime" &&
            !(rule.type === "forbid" && rule.types && e.layer === "type"))
        )
          continue;
        const a = g.nodes[e.from]!.at.path,
          b = g.nodes[e.to]!.at.path;
        const reason = a + " → " + b + " · " + e.layer;
        if (rule.type === "forbid") {
          if (matches(a, rule.from) && matches(b, rule.to))
            add(e.sites[0]!.at, "Forbidden import · " + reason);
        } else {
          const from = rule.order.findIndex((p) => matches(a, p)),
            to = rule.order.findIndex((p) => matches(b, p));
          if (to >= 0 && from > to) add(e.sites[0]!.at, "Upward layer dependency · " + reason);
        }
      }
    }
  });
  return { rows, count };
}
