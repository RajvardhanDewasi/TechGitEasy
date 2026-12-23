import { A, B, entity, excerpt, fileOf, type Snapshot } from "./repository";
import { trace, explain, type Hit } from "./paths";

// These two reviewed manifests share explicit logical keys. No rename inference.
export function compare() {
  return Array.from(new Set([...A.nodes, ...B.nodes].map((n) => n.id))).flatMap((id) => {
    const before = entity(A, id),
      after = entity(B, id);
    if (before && after && excerpt(A, id) === excerpt(B, id)) return [];
    return [
      {
        id,
        kind: (before ?? after).kind,
        name: (before ?? after).name,
        status: !before ? "Added" : !after ? "Deleted" : "Modified",
        before,
        after,
      },
    ];
  });
}
export const changes = compare();
export function changeIds(s: Snapshot) {
  return changes.filter((c) => c.kind !== "File" && entity(s, c.id)).map((c) => c.id);
}
export const priorities = ["High", "Medium", "Low", "Unknown"] as const;
function shortest(paths: Hit[], s: Snapshot, test: string) {
  return paths
    .filter((h) => fileOf(s, h.id).id === test)
    .sort(
      (a, b) => Number(a.inferred) - Number(b.inferred) || a.path.length - b.path.length,
    )[0];
}
export function rank(s: Snapshot, ids: string[]) {
  const paths = ids.flatMap((id) => trace(s.links, id));
  const fallback = ids.flatMap((id) => trace(s.links, entity(s, id).file));
  return s.files
    .filter((f) => f.test)
    .map((f) => {
      const semantic = shortest(
        paths.filter((h) => entity(s, h.id).kind !== "File"),
        s,
        f.id,
      );
      const hit = semantic ?? shortest(fallback, s, f.id);
      const changed = ids.some((id) => entity(s, id).file === f.id);
      const tier = changed
        ? 0
        : !hit
          ? 3
          : !semantic || hit.inferred
            ? 2
            : hit.path.length === 1
              ? 0
              : 1;
      const reason = changed
        ? "Selected test changed"
        : !hit
          ? "No known path"
          : !semantic
            ? "File import only"
            : hit.inferred
              ? "Inferred path"
              : tier === 0
                ? "Direct call"
                : "Indirect call";
      return {
        file: f,
        hit,
        tier,
        priority: priorities[tier],
        reason,
        distance: hit?.path.length ?? 0,
      };
    })
    .sort(
      (a, b) =>
        a.tier - b.tier || a.distance - b.distance || a.file.path.localeCompare(b.file.path),
    );
}
export function checklist(s: Snapshot, ids: string[]) {
  return [
    "# PaperTrade · Demo test checklist · " + s.revision,
    "Change · " + ids.map((x) => entity(s, x).name).join(", "),
    "Coverage unavailable. No tests executed. Run the full suite for final verification.",
    ...rank(s, ids).map(
      (r) =>
        (r.hit || !r.tier ? "- [ ] " : "- ") +
        r.file.path +
        " · " +
        r.priority +
        " · " +
        r.reason +
        (r.hit ? " · " + explain(s, r.hit) : ""),
    ),
  ].join("\n\n");
}
export function impactText(s: Snapshot, id: string, max = Infinity) {
  return [
    "## " + entity(s, id).name + " · " + s.revision,
    "Depth " +
      (Number.isFinite(max) ? max : "all") +
      " · Potential effects only. " +
      s.diagnostics.length +
      " unresolved sites in sample.",
    ...trace(s.links, id, true, max).map(
      (h) => "- " + (h.inferred ? "Inferred" : "Resolved") + " · " + explain(s, h),
    ),
  ].join("\n\n");
}
export function comparisonText() {
  return [
    "# PaperTrade · Demo comparison A → B",
    ...changes.map((c) => c.status + " · " + c.name),
    ...[A, B].flatMap((s) => [
      ...changeIds(s).map((id) => impactText(s, id)),
      s === A ? "Historical only" : "Head checklist",
      checklist(s, changeIds(s)),
    ]),
  ].join("\n\n");
}
