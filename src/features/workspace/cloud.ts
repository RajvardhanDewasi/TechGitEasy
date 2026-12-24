import { sessionChanged } from "@/features/account";
import { z } from "zod";
import { cloudRow } from "@/lib/metadata";
export class CloudProblem extends Error {}
export function cloudMessage(e: unknown) {
  return e instanceof CloudProblem
    ? e.message
    : "Cloud data unavailable. Check your connection and retry.";
}
export async function cloud(
  owner: string,
  path: string,
  method = "GET",
  input?: unknown,
): Promise<unknown> {
  const res = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: { "X-Workspace": owner, ...(input ? { "Content-Type": "application/json" } : {}) },
    body: input ? JSON.stringify(input) : undefined,
  });
  if (res.status === 401) {
    sessionChanged();
    throw new CloudProblem("Session expired. Sign in again.");
  }
  if (res.status === 403)
    throw new CloudProblem("Access denied. Sign out and sign in again before retrying.");
  if (res.status === 404) throw new CloudProblem("Record unavailable. Refresh this page.");
  if (res.status === 409)
    throw new CloudProblem("Already saved. Refresh to see the latest version.");
  if (!res.ok)
    throw new CloudProblem("Cloud action failed. Refresh to check the latest state.");
  return res.status === 204 ? null : res.json();
}
const external = z.object({
  source: z.literal("PUBLIC_GITHUB"),
  id: z.string().regex(/^\w+$/),
  name: z.string(),
  githubUrl: z.string(),
  lastOpenedAt: z.string().nullable(),
  snapshots: z
    .array(z.object({ fileCount: z.number(), hash: z.string(), analysisVersion: z.string() }))
    .length(1),
});
export type External = z.infer<typeof external>;
export async function listCloud(owner: string) {
  const rows: (External | z.infer<typeof cloudRow>)[] = [];
  let offset: number | null = 0;
  do {
    const page: { items: typeof rows; nextOffset?: number | null } = z
      .object({
        items: z.array(z.union([cloudRow, external])),
        nextOffset: z.int().nullable().optional(),
      })
      .parse(await cloud(owner, "repositories" + (offset ? "?offset=" + offset : "")));
    rows.push(...page.items);
    offset = page.nextOffset ?? null;
  } while (offset !== null && offset === rows.length && offset > 0);
  return rows;
}
