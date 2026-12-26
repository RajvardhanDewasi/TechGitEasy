import ts from "typescript";
import type { link } from "./references";
import type { Span } from "./model";
import { category } from "@/ingestion/scan";

export type Registration = {
  at: Span;
  kind: string;
  title: string;
  runner: string;
  callback?: string;
  disabled: boolean;
  confirmed: boolean;
};
export type TestFile = { path: string; definitions: Registration[] };
export function discover(ctx: ReturnType<typeof link>) {
  const { work, at, lookup, byNode, origin, out } = ctx;
  const files = new Map<string, TestFile>();
  for (const f of out.files)
    if (category(f.path).kind === "Test") files.set(f.path, { path: f.path, definitions: [] });
  const skipped = new Set<string>();
  for (const { node: n, owner } of work) {
    if (!ts.isCallExpression(n)) continue;
    let expr = n.expression;
    const mods: string[] = [];
    while (
      ts.isPropertyAccessExpression(expr) &&
      ["only", "skip", "todo", "concurrent", "fails"].includes(expr.name.text)
    ) {
      mods.push(expr.name.text);
      expr = expr.expression;
    }
    const info = origin(expr);
    if (info && !["vitest", "@jest/globals"].includes(info.source)) continue;
    if (
      !info &&
      (!ts.isIdentifier(expr) ||
        lookup(expr) ||
        ctx.host.checker?.getSymbolAtLocation(expr)?.declarations?.length)
    )
      continue;
    const kind = info?.name ?? (ts.isIdentifier(expr) ? expr.text : "");
    if (!["describe", "test", "it"].includes(kind)) continue;
    const loc = at(n);
    if (!info && !files.has(loc.path)) continue;
    const arg = n.arguments[1],
      title = n.arguments[0];
    const callback = arg && (byNode.get(arg) ?? lookup(arg));
    const disabled =
      mods.includes("skip") || mods.includes("todo") || skipped.has(owner?.id ?? "");
    if (disabled && kind === "describe" && callback) skipped.add(callback.id);
    const entry: TestFile = files.get(loc.path) ?? { path: loc.path, definitions: [] };
    files.set(loc.path, entry);
    entry.definitions.push({
      at: loc,
      kind,
      title:
        title && ts.isStringLiteralLike(title) ? title.text.slice(0, 200) : "(dynamic title)",
      runner: info?.source === "vitest" ? "Vitest" : info ? "Jest" : "Jest/Vitest global",
      callback: callback?.id,
      disabled,
      confirmed: !!callback?.metrics && !ctx.host.broken.has(n.getSourceFile().fileName),
    });
  }
  return [...files.values()];
}
