import { z } from "zod";
import { limits, fail, checkPaths, category, type Candidate } from "./scan";
export function parseAddress(value: string, branch = "") {
  const input = value.trim(),
    text = input.includes("://") ? input : "https://github.com/" + input;
  const bad =
    "Use https://github.com/owner/repository without credentials, extra paths or parameters.";
  if (
    !/^https:\/\/github\.com\//i.test(text) ||
    /[\\%?#\s]/.test(text) ||
    text.includes("..") ||
    text.includes("/./")
  )
    return fail(bad);
  const url = new URL(text);
  const [, owner = "", raw = "", ...parts] = url.pathname.replace(/\/$/, "").split("/");
  const repo = raw.replace(/\.git$/i, "");
  if (
    url.hostname !== "github.com" ||
    !/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(owner) ||
    owner.includes("--") ||
    !/^[\w.-]{1,100}$/.test(repo) ||
    repo === "." ||
    (parts.length && (parts.shift() !== "tree" || !parts.length))
  )
    return fail(bad);
  const ref = branch.trim() || parts.join("/");
  if (
    ref &&
    (ref.length > 128 ||
      ref
        .split("/")
        .some(
          (p) =>
            !/^\w[\w.-]*$/.test(p) ||
            p.includes("..") ||
            p.endsWith(".") ||
            p.endsWith(".lock"),
        ))
  )
    return fail("Use a branch such as main or feature/update, up to 128 characters.");
  return { owner, repo, ref, url: "https://github.com/" + owner + "/" + repo };
}
const sha = z.string().regex(/^[a-f0-9]{40}$/);
const metadata = z.object({
  private: z.literal(false),
  visibility: z.literal("public").optional(),
  default_branch: z.string(),
  description: z.string().nullish(),
  language: z.string().nullish(),
  size: z.number(),
  updated_at: z.string(),
  license: z.object({ name: z.string() }).nullish(),
});
async function get(url: string, signal: AbortSignal, max: number) {
  signal.throwIfAborted();
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(25000)]),
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
  });
  if ([403, 429].includes(response.status))
    fail("GitHub access or request limit reached. Try later or upload ZIP.");
  if (response.status === 409) fail("Empty repository. Choose a populated branch.");
  if (!response.ok || !response.body)
    return fail("Repository, branch or file unavailable. Check public access or upload ZIP.");
  const reader = response.body.getReader(),
    chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      void reader.cancel();
      fail("GitHub response exceeds browser limits.");
    }
    chunks.push(value);
  }
  const result = new Uint8Array(total);
  let start = 0;
  for (const chunk of chunks) {
    result.set(chunk, start);
    start += chunk.length;
  }
  return result;
}
export async function api(path: string, signal: AbortSignal): Promise<unknown> {
  return JSON.parse(
    new TextDecoder().decode(
      await get("https://api.github.com/repos/" + path, signal, 4000000),
    ),
  );
}
export async function preview(value: string, branch: string, signal: AbortSignal) {
  const target = parseAddress(value, branch),
    base = target.owner + "/" + target.repo;
  const info = metadata.parse(await api(base, signal));
  const ref = parseAddress(target.url, target.ref || info.default_branch).ref;
  if (!ref) fail("Missing default branch.");
  const commit = z
    .object({ sha, commit: z.object({ tree: z.object({ sha }) }) })
    .parse(await api(base + "/commits/" + encodeURIComponent(ref), signal));
  const branches = z
    .array(z.object({ name: z.string() }))
    .parse(await api(base + "/branches?per_page=100", signal));
  return {
    ...target,
    ...info,
    ref,
    commit: commit.sha,
    tree: commit.commit.tree.sha,
    branches: branches.map((b) => b.name),
  };
}
export type Preview = Awaited<ReturnType<typeof preview>>;
export async function github(
  info: Pick<Preview, "owner" | "repo" | "tree" | "commit">,
  signal: AbortSignal,
  progress: (n: number, total: number, bytes: number) => void,
) {
  const base = info.owner + "/" + info.repo;
  const { tree, truncated } = z
    .object({
      truncated: z.boolean(),
      tree: z.array(
        z.object({
          path: z.string(),
          type: z.string(),
          mode: z.string(),
          size: z.int().nonnegative().optional(),
          sha,
        }),
      ),
    })
    .parse(await api(base + "/git/trees/" + info.tree + "?recursive=1", signal));
  if (truncated) fail("GitHub returned a truncated tree. Upload a ZIP instead.");
  const paths = checkPaths(tree.map((t) => ({ path: t.path, directory: t.type === "tree" })));
  let bytes = 0;
  const files: Candidate[] = [],
    queue = new Map<string, Candidate[]>();
  for (const [i, t] of tree.entries()) {
    if (t.type === "tree") continue;
    const path = paths[i]!,
      item: Candidate = { path };
    files.push(item);
    if (!["100644", "100755"].includes(t.mode) || t.type !== "blob") {
      item.skip = "Link or submodule";
      continue;
    }
    if (!category(path).language) continue;
    if (t.size === undefined || t.size > limits.sourceFileBytes)
      fail("Individual file exceeds 500 KB or size unavailable.");
    bytes += t.size ?? 0;
    if (bytes > limits.expandedBytes) fail("Repository exceeds 50 MB.");
    const group = queue.get(t.sha) ?? [];
    group.push(item);
    queue.set(t.sha, group);
  }
  if ([...queue.values()].flat().length > limits.sourceFiles)
    fail("More than 500 supported files.");
  const total = [...queue.values()].flat().length;
  const groups = [...queue.values()];
  let done = 0;
  bytes = 0;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (groups.length) {
        const group = groups.shift()!;
        const path = group[0]!.path.split("/").map(encodeURIComponent).join("/");
        try {
          const data = await get(
            "https://raw.githubusercontent.com/" + base + "/" + info.commit + "/" + path,
            signal,
            limits.sourceFileBytes,
          );
          bytes += data.length * group.length;
          if (bytes > limits.expandedBytes) fail("Repository exceeds 50 MB.");
          for (const file of group) file.data = data;
        } catch (error) {
          signal.throwIfAborted();
          if (error instanceof Error && /limit|exceeds/.test(error.message)) throw error;
          for (const file of group) file.skip = "Retrieval failed";
        }
        done += group.length;
        progress(done, total, bytes);
      }
    }),
  );
  if (files.some((f) => f.skip === "Retrieval failed") && !files.some((f) => f.data))
    fail("GitHub file retrieval failed. Check connectivity or upload a ZIP.");
  return files;
}
