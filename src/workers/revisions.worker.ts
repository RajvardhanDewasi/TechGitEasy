import { checkRules, type Rules } from "@/analysis/boundaries";
import { plan, hashes } from "@/analysis/semantic/incremental";
import { evolution, type Evolution } from "@/analysis/evolution";
import type { Version } from "@/analysis/revisions";
import { commits } from "@/ingestion/revisions";
import { validGraph } from "@/analysis/graph/build";
import { valid } from "@/analysis/semantic";
import { input } from "@/analysis/semantic/model";
import { revision, pullInfo } from "@/ingestion/revisions";
import { Problem } from "@/ingestion/scan";
import { build, reviewPull, type Pair } from "@/analysis/revisions";
export type Source =
  | { kind: "active"; value: Version }
  | { kind: "local"; repo: string; snapshot: string; scope: string }
  | { kind: "remote"; url: string; sha: string };
export type Request =
  | { kind: "rules"; rules: Rules; r: Version["r"] }
  | { kind: "history"; url: string; sha: string; page: number }
  | { kind: "open"; source: Source }
  | { kind: "evolve"; left: Source; right: Source }
  | { kind: "pull"; url: string };
export type Reply =
  | { kind: "rules"; result: ReturnType<typeof checkRules> }
  | { kind: "history"; commits: Awaited<ReturnType<typeof commits>> }
  | { kind: "open"; value: Version }
  | { kind: "evolve"; result: Evolution }
  | { kind: "pull"; pair: Pair }
  | { kind: "progress" | "error"; message: string };
self.onmessage = async ({ data }: MessageEvent<Request>) => {
  const signal = new AbortController().signal;
  const send = (m: Reply) => self.postMessage(m);
  const stage = (message: string) => send({ kind: "progress", message });
  try {
    async function load(source: Source): Promise<Version> {
      if (source.kind === "active") return source.value;
      if (source.kind === "remote")
        return build(await revision(source.url, source.sha, signal, stage));
      const db = (await import("@/storage/local")).localWorkspace(source.scope);
      const project = await db.openImport(source.repo, source.snapshot);
      const r = await db.readSemantic(project.meta);
      return r &&
        r.quality &&
        valid(r, input(project.meta, project.files)) &&
        validGraph(r.graph, r)
        ? { project, r }
        : build(project);
    }
    if (data.kind === "rules") send({ kind: "rules", result: checkRules(data.r, data.rules) });
    if (data.kind === "history")
      send({ kind: "history", commits: await commits(data.url, data.sha, data.page, signal) });
    if (data.kind === "open") send({ kind: "open", value: await load(data.source) });
    if (data.kind === "evolve")
      send({
        kind: "evolve",
        result: evolution(await load(data.left), await load(data.right)),
      });
    if (data.kind === "pull") {
      stage("Reading pull request…");
      const pr = await pullInfo(data.url, signal);
      const trees = new Map();
      const base = build(await revision(pr.base, pr.merge, signal, stage), { trees });
      const next = await revision(pr.fork, pr.head, signal, stage);
      const cache =
        pr.base === pr.fork
          ? plan(base.r, hashes(base.project), hashes(next), trees)
          : undefined;
      const head = build(next, cache?.reuse);
      stage("Comparing immutable revisions…");
      send({ kind: "pull", pair: reviewPull(pr, base, head) });
    }
  } catch (e) {
    send({
      kind: "error",
      message:
        e instanceof Problem
          ? e.message
          : "Analysis unavailable. Check public access, file limits and snapshot completeness.",
    });
  }
};
