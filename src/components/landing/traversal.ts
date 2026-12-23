import { components, edges, type Id, type LinkEvidence } from "./sample";

// Edges point to dependencies. Walk backwards to find consumers.
// Small, unweighted sample only. Each predecessor gives one shortest explanation.
export function traceSample(start: Id, links: readonly LinkEvidence[] = edges) {
  const incoming = new Map<Id, LinkEvidence[]>();
  for (const link of links) {
    if (link.inferred) continue;
    const bucket = incoming.get(link.to) ?? [];
    bucket.push(link);
    incoming.set(link.to, bucket);
  }
  const queue = [start];
  const distance = new Map<Id, number>([[start, 0]]);
  const evidence = new Map<Id, LinkEvidence>();
  for (const current of queue) {
    for (const link of incoming.get(current) ?? []) {
      if (distance.has(link.from)) continue;
      distance.set(link.from, distance.get(current)! + 1);
      evidence.set(link.from, link);
      queue.push(link.from);
    }
  }
  const resolved = queue.slice(1);
  // Only the terminal UI request is inferred in PaperTrade. Keep its path
  // separate so a matching URL cannot increase the resolved impact counts.
  const reached = new Set(queue);
  const inferred: Id[] = [];
  for (const link of links) {
    if (!link.inferred || !reached.has(link.to) || distance.has(link.from)) continue;
    distance.set(link.from, distance.get(link.to)! + 1);
    evidence.set(link.from, link);
    inferred.push(link.from);
  }
  return {
    distance,
    evidence,
    inferred,
    dependents: [...resolved, ...inferred],
    direct: resolved.filter((id) => distance.get(id) === 1),
    indirect: resolved.filter((id) => distance.get(id)! > 1),
    tests: resolved.filter((id) => components[id].kind === "Test file"),
  };
}
export function neighbors(id: Id) {
  return new Set(
    edges
      .filter((edge) => edge.from === id || edge.to === id)
      .flatMap((edge) => [edge.from, edge.to]),
  );
}
