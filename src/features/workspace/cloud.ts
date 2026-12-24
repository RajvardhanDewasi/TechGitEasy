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
export async function listCloud(owner: string) {
  return z.object({ items: z.array(cloudRow) }).parse(await cloud(owner, "repositories")).items;
}
