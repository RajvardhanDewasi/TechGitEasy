import { z } from "zod";
import { api, github, parseAddress } from "./github";
import { fail, scan } from "./scan";
import { analyze } from "./analyze";

const sha = z.string().regex(/^[0-9a-f]{40}$/);
const branch = z.object({
  sha,
  repo: z.object({ private: z.literal(false), full_name: z.string() }),
});
const pull = z.object({
  title: z.string().max(500),
  state: z.string(),
  changed_files: z.int().nonnegative(),
  base: branch,
  head: branch,
});
const change = z.object({
  filename: z.string().max(512),
  status: z.string(),
  previous_filename: z.string().optional(),
  additions: z.int(),
  deletions: z.int(),
});
export function pullAddress(url: string) {
  const match = /^(https:\/\/github\.com\/[\w-]+\/[\w.-]+)\/pull\/([1-9]\d{0,9})\/?$/.exec(
    url.trim(),
  );
  if (!match) return fail("Enter https://github.com/owner/repository/pull/123");
  const { owner, repo } = parseAddress(match[1]!);
  return { base: owner + "/" + repo, number: match[2]! };
}
export async function pullInfo(url: string, signal: AbortSignal) {
  const { base, number } = pullAddress(url);
  const path = base + "/pulls/" + number;
  const first = pull.parse(await api(path, signal));
  if (first.base.repo.full_name.toLowerCase() !== base.toLowerCase())
    fail("Repository mismatch.");
  const fork = first.head.repo.full_name;
  if (!/^[\w-]+\/[\w.-]+$/.test(fork)) fail("Invalid public fork.");
  parseAddress(fork);
  const range = first.base.sha + "..." + first.head.sha;
  const compared = z
    .object({ merge_base_commit: z.object({ sha }) })
    .parse(await api(base + "/compare/" + range + "?per_page=1", signal));
  const files: z.infer<typeof change>[] = [];
  for (let page = 1; page <= 30 && files.length < first.changed_files; page++) {
    const batch = change
      .array()
      .max(100)
      .parse(await api(path + "/files?per_page=100&page=" + page, signal));
    files.push(...batch);
    if (batch.length < 100) break;
  }
  const end = pull.parse(await api(path, signal));
  if (
    first.head.sha !== end.head.sha ||
    first.base.sha !== end.base.sha ||
    first.changed_files !== end.changed_files
  )
    fail("Pull request changed while reading. Refresh to retry.");
  return {
    base,
    number,
    title: first.title,
    state: first.state,
    baseTip: first.base.sha,
    merge: compared.merge_base_commit.sha,
    head: first.head.sha,
    fork,
    files,
    total: first.changed_files,
    incomplete: new Set(files.map((x) => x.filename)).size !== first.changed_files,
  };
}
export type Pull = Awaited<ReturnType<typeof pullInfo>>;
export async function revision(
  repoPath: string,
  id: string,
  signal: AbortSignal,
  stage: (text: string) => void,
) {
  const { owner, repo, url } = parseAddress(repoPath),
    base = owner + "/" + repo;
  sha.parse(id);
  z.object({ private: z.literal(false) }).parse(await api(base, signal));
  const commit = z
    .object({ sha, tree: z.object({ sha }) })
    .parse(await api(base + "/git/commits/" + id, signal));
  if (commit.sha !== id) fail("Unexpected GitHub commit.");
  const files = await github(
    { owner, repo, commit: id, tree: commit.tree.sha },
    signal,
    (n, t) => stage("Reading " + id.slice(0, 8) + " · " + n + " / " + t),
  );
  const scanned = await scan(files, () => {});
  return analyze(
    scanned,
    { source: "GitHub", owner, name: repo, url, commit: id, branch: id },
    performance.now(),
    stage,
  );
}

export async function commits(
  repoPath: string,
  anchor: string,
  page: number,
  signal: AbortSignal,
) {
  const { owner, repo } = parseAddress(repoPath);
  sha.parse(anchor);
  z.int().min(1).max(100).parse(page);
  return z
    .array(
      z.object({
        sha,
        commit: z.object({ committer: z.object({ date: z.string() }).nullable() }),
      }),
    )
    .max(30)
    .parse(
      await api(
        owner + "/" + repo + "/commits?sha=" + anchor + "&per_page=30&page=" + page,
        signal,
      ),
    )
    .map((x) => ({ sha: x.sha, date: x.commit.committer?.date }));
}
