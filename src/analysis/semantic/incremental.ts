import type ts from "typescript";
import type { Project } from "@/ingestion/analyze";
import type { Declaration, Result } from "./model";
import { engine, supported } from "./model";
export type Reuse = {
  trees?: Map<string, ts.SourceFile>;
  declarations?: Map<string, Declaration>;
};
export function plan(
  previous: Result,
  hashes: [string, string][],
  next: [string, string][],
  trees?: Map<string, ts.SourceFile>,
) {
  const full = (reason: string) => ({
    reuse: undefined,
    reason,
    retained: 0,
    invalidated: next.length,
  });
  if (
    previous.version !== engine ||
    previous.mode !== "semantic" ||
    previous.partial ||
    previous.files.some((f) => !f.parsed)
  )
    return full("Incomplete or incompatible baseline");
  const old = new Map(hashes);
  if (next.length !== old.size || next.some(([p]) => !old.has(p)))
    return full("File set changed");
  const changed = new Set(next.filter(([p, h]) => old.get(p) !== h).map(([p]) => p));
  for (const p of changed)
    if (!supported.test(p) || /\.d\.[cm]?ts$|(^|\/)([^/]+\.)?config\./i.test(p))
      return full("Configuration, ambient or resolution input changed");
  const parents = new Map<string, Set<string>>();
  for (const b of [...previous.imports, ...previous.exports])
    if (b.path) {
      const set = parents.get(b.path) ?? new Set<string>();
      set.add(b.at.path);
      parents.set(b.path, set);
    }
  for (const path of changed) for (const from of parents.get(path) ?? []) changed.add(from);
  const declarations = new Map<string, Declaration>();
  for (const s of previous.symbols)
    if (!changed.has(s.at.path))
      declarations.set(JSON.stringify([s.at.path, s.at.start, s.kind]), s);
  if (trees) for (const path of changed) trees.delete("/" + path);
  const retained = previous.files.filter((f) => !changed.has(f.path)).length;
  if (!retained) return full("All source files affected");
  return {
    reuse: { trees, declarations },
    reason: "Unchanged declaration metadata reused · semantic links rebuilt",
    retained,
    invalidated: previous.files.length - retained,
  };
}
export function hashes(project: Project): [string, string][] {
  return project.files.map((f) => [f.path, f.hash]);
}
