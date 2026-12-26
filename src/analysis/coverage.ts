import { z } from "zod";
import type { Result } from "./semantic/model";
export const maxBytes = 5 * 1024 * 1024;
const line = z.int().positive();
const record = z.object({
  testPath: z.string(),
  sourcePath: z.string(),
  coveredRanges: z.array(z.tuple([line, line])).min(1),
});
const manifest = z.object({
  snapshotId: z.string(),
  manifest: z.string(),
  runner: z.enum(["jest", "vitest"]),
  runId: z.string().min(1).max(120),
  records: z.array(record).max(10000),
});
const position = z.object({ line });
const istanbul = z.record(
  z.string(),
  z.object({
    path: z.string().optional(),
    statementMap: z.record(z.string(), z.object({ start: position, end: position })),
    s: z.record(z.string(), z.int().nonnegative()),
  }),
);
export type Range = { path: string; start: number; end: number; test?: string };
export type Coverage = {
  label: string;
  records: Range[];
  summary: { path: string; hits: number; total: number }[];
};
export function coverage(r: Result, text: string): Coverage {
  if (new TextEncoder().encode(text).length > maxBytes) throw Error("Limit");
  const records: Range[] = [],
    counts = new Map<string, { path: string; hits: number; total: number }>();
  const paths = new Map(r.files.map((f) => [f.path, f.size!.lines]));
  const tests = new Map(r.testFiles?.map((f) => [f.path, f.definitions]));
  const cache = new Map<string, string>();
  function resolve(raw: string) {
    const known = cache.get(raw);
    if (known) return known;
    if (raw.length > 2048 || /\p{Cc}/u.test(raw)) throw Error("Path");
    const p = raw.replaceAll("\\", "/").replace(/^\.\//, "");
    if (p.split("/").includes("..") || p.includes("://")) throw Error("Unsafe");
    const matches = paths.has(p)
      ? [p]
      : /^(?:[A-Za-z]:)?\//.test(p)
        ? [...paths.keys()].filter((x) => p.endsWith("/" + x))
        : [];
    if (matches.length !== 1 || cache.size >= 1000) throw Error("Path");
    cache.set(raw, matches[0]!);
    return matches[0]!;
  }
  let total = 0;
  function add(path: string, start: number, end: number, hits: number, test?: string) {
    if (
      ++total > 50000 ||
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      !Number.isSafeInteger(hits) ||
      start < 1 ||
      end < start ||
      end > paths.get(path)!
    )
      throw Error("Range");
    const item = counts.get(path) ?? { path, hits: 0, total: 0 };
    item.total++;
    if (hits > 0) {
      item.hits++;
      records.push({ path, start, end, test });
    }
    counts.set(path, item);
  }
  let label: string;
  if (/^SF:/m.test(text)) {
    label = "LCOV · aggregate line records · revision unverified";
    let path = "";
    for (const row of text.split(/\r?\n/)) {
      if (row.startsWith("SF:")) {
        if (path) throw Error("Invalid");
        path = resolve(row.slice(3));
      }
      if (row.startsWith("DA:")) {
        const m = /^DA:(\d+),(\d+)(?:,[^,]*)?$/.exec(row);
        if (!path || !m) throw Error("Invalid");
        add(path, Number(m[1]), Number(m[1]), Number(m[2]));
      }
      if (row === "end_of_record") path = "";
    }
    if (path) throw Error("Truncated");
  } else {
    const raw: unknown = JSON.parse(text);
    if (raw && typeof raw === "object" && "records" in raw) {
      const input = manifest.parse(raw);
      if (input.snapshotId !== r.snapshot || input.manifest !== r.manifest)
        return { label: "Stale manifest · ignored", records: [], summary: [] };
      label = "Per-test positive ranges · " + input.runner + " · " + input.runId;
      for (const row of input.records) {
        const test = resolve(row.testPath),
          path = resolve(row.sourcePath);
        if (
          !tests
            .get(test)
            ?.some(
              (d) =>
                d.kind !== "describe" &&
                d.confirmed &&
                !d.disabled &&
                (d.runner === "Jest/Vitest global" || d.runner.toLowerCase() === input.runner),
            )
        )
          throw Error("Test");
        for (const [start, end] of row.coveredRanges) add(path, start, end, 1, test);
      }
    } else {
      label = "Istanbul · aggregate statements · revision unverified";
      for (const [key, item] of Object.entries(istanbul.parse(raw))) {
        const path = resolve(item.path ?? key);
        if (resolve(key) !== path) throw Error("Incompatible paths");
        if (Object.keys(item.s).length !== Object.keys(item.statementMap).length)
          throw Error("Count");
        for (const [id, s] of Object.entries(item.statementMap))
          add(path, s.start.line, s.end.line, item.s[id]!);
      }
    }
  }
  if (!total) throw Error("Empty");
  return { label, records, summary: [...counts.values()] };
}
