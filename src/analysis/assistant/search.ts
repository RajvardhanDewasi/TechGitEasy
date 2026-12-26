import type { Result, Span } from "../semantic/model";
import { trace } from "../impact/trace";
export type Search = {
  r: Result;
  question: string;
  node?: number;
  files: { path: string; code: string; id: string }[];
};
export type Proof = { id: string; at: Span; reason: string };
const words = (v: string) =>
  v
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .match(/[\p{L}\p{N}_]+/gu) ?? [];
export function retrieve({ r, question, node, files }: Search) {
  const g = r.graph!,
    q = question.toLowerCase(),
    query = new Set(
      words(question).filter(
        (x) =>
          x.length > 1 &&
          ![
            "what",
            "how",
            "explain",
            "does",
            "the",
            "and",
            "are",
            "for",
            "this",
            "which",
          ].includes(x),
      ),
    );
  const source = new Map(files.map((f) => [f.path, f])),
    byId = new Map(r.symbols.map((s) => [s.id, s]));
  const df = new Map<string, number>();
  const docs = g.nodes.map((n, i) => {
    const { at, label } = n,
      doc = source.get(at.path)!,
      name = byId.get(n.key)?.name ?? label;
    const tokens = words(
      [
        label,
        n.kind,
        at.path,
        ...(byId.get(n.key)?.roles ?? []),
        doc.code.slice(at.start, Math.min(at.start + 3000, at.end || 800)),
      ].join(" "),
    );
    const counts = new Map<string, number>();
    for (const t of tokens) if (query.has(t)) counts.set(t, (counts.get(t) ?? 0) + 1);
    for (const t of counts.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    const exact = [name, at.path, at.path.split("/").at(-1)!].some(
      (x) => x.length > 1 && q.includes(x.toLowerCase()),
    );
    return { i, counts, length: tokens.length, score: i === node ? 1e6 : exact ? 1000 : 0 };
  });
  const avg = docs.reduce((sum, d) => sum + d.length, 0) / docs.length || 1;
  for (const d of docs)
    for (const [t, n] of d.counts)
      d.score +=
        (Math.log(1 + (docs.length - df.get(t)! + 0.5) / (df.get(t)! + 0.5)) * n * 2.2) /
        (n + 1.2 * (0.25 + (0.75 * d.length) / avg));
  const ranked = docs.filter((d) => d.score > 0).sort((a, b) => b.score - a.score || a.i - b.i);
  const selected =
    ranked[0]?.i ?? (/architect|onboard|entry point/i.test(q) ? g.ranking[0]?.node : undefined);
  const evidence: Proof[] = [];
  const seen = new Set<string>();
  function add(at: Span, reason: string) {
    const key = JSON.stringify([at.file, at.line]);
    if (seen.has(key) || evidence.length >= 10) return;
    seen.add(key);
    evidence.push({ at, id: "L" + (evidence.length + 1), reason });
  }
  if (selected !== undefined) {
    const seed = g.nodes[selected]!;
    add(seed.at, seed.kind + " · " + seed.label);
    if (/impact|affect|test|caller|change/i.test(q)) {
      const result = trace(r, { depth: 5, node: selected, change: -1 });
      for (const row of result.rows.slice(0, 5)) {
        const e = g.edges[row.path.at(-1)!]!;
        add(
          e.sites[0]!.at,
          "Potential dependent · " +
            row.layer +
            " · " +
            row.path.length +
            " hops · " +
            g.nodes[row.node]!.label,
        );
      }
    }
    if (/architect|onboard|entry point/i.test(q))
      for (const { node } of g.ranking.slice(0, 2))
        add(g.nodes[node]!.at, "Highly linked module");
    for (const { i } of ranked.slice(1, 4)) {
      const n = g.nodes[i]!;
      add(n.at, "Search match · " + n.label);
    }
    for (const e of g.edges) {
      if (
        (e.from !== selected && e.to !== selected) ||
        (e.type === "DEFINES" && seed.kind !== "File")
      )
        continue;
      const other = g.nodes[e.from === selected ? e.to : e.from]!;
      const why = [e.layer, g.nodes[e.from]!.label, e.type, g.nodes[e.to]!.label].join(" ");
      add(e.sites[0]!.at, why);
      add(other.at, why);
      if (evidence.length >= 8) break;
    }
    for (const ref of r.refs)
      if (ref.target === seed.key) add(ref.at, "Reference · " + ref.kind);
  }
  return evidence;
}
