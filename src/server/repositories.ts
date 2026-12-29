import "server-only";
import { createHash } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { repository } from "./reviewed";
import type { Revision } from "@/lib/legacy";
import { analysisVersion, counts, change, create, approval, preferences } from "@/lib/metadata";
import { publicImport } from "@/lib/metadata";
import { Failure } from "./http";

function snapshot(rev: Revision) {
  if (!repository) throw new Failure(400, "INVALID_INPUT");
  const data = repository.snapshots[rev];
  const hash = createHash("sha256").update(JSON.stringify(data.files)).digest("hex");
  const { symbolCount, ...metrics } = counts(data);
  return {
    hash,
    ...metrics,
    analysisVersion,
    summary: { create: { symbolCount, status: "FIXTURE" } },
  };
}
const approved = repository ? { A: snapshot("A"), B: snapshot("B") } : undefined;
const selectSnapshot = {
  hash: true,
  analysisVersion: true,
  analyzedAt: true,
  fileCount: true,
  functionCount: true,
  dependencyCount: true,
  languages: true,
  summary: { select: { symbolCount: true, status: true, durationMs: true } },
} as const;
const select = {
  id: true,
  name: true,
  source: true,
  defaultBranch: true,
  githubUrl: true,
  createdAt: true,
  updatedAt: true,
  lastOpenedAt: true,
  snapshots: { select: selectSnapshot, orderBy: { analyzedAt: "asc" } },
} as const;
function describe<T extends { hash: string; analysisVersion: string }>(s: T) {
  const revision =
    approved && s.analysisVersion === analysisVersion
      ? (Object.keys(approved) as Revision[]).find((k) => approved[k].hash === s.hash)
      : undefined;
  return { ...s, revision: revision ?? null };
}
function present<T extends { snapshots: { hash: string; analysisVersion: string }[] }>(r: T) {
  return { ...r, snapshots: r.snapshots.map(describe) };
}
export type Page = { limit: number; offset: number };
function page<T>(items: T[], { limit, offset }: Page) {
  return {
    items: items.slice(0, limit),
    nextOffset: items.length > limit ? offset + limit : null,
  };
}
export function repositories(db: PrismaClient, ownerId: string) {
  const owned = (id: string) => ({ id, ownerId });
  return {
    async list(p: Page) {
      const rows = await db.repository.findMany({
        where: { ownerId },
        select,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: p.limit + 1,
        skip: p.offset,
      });
      return page(rows.map(present), p);
    },
    async get(id: string) {
      return present(await db.repository.findUniqueOrThrow({ where: owned(id), select }));
    },
    async create(input: unknown) {
      if (input && typeof input === "object" && "url" in input) {
        const { name, url, commit, hash, fileCount, languages } = publicImport.parse(input);
        if (Object.values(languages).reduce((n, x) => n + x, 0) !== fileCount)
          throw new Failure(400, "INVALID_COUNTS");
        return present(
          await db.repository.create({
            data: {
              ownerId,
              name,
              githubUrl: url,
              source: "PUBLIC_GITHUB",
              publicKey: url.toLowerCase() + "@" + commit,
              snapshots: {
                create: { analysisVersion: "reported-" + commit, hash, fileCount, languages },
              },
            },
            select,
          }),
        );
      }
      if (!repository || !approved) throw new Failure(400, "INVALID_INPUT");
      const { name, revision } = create.parse(input);
      return present(
        await db.repository.create({
          data: {
            ownerId,
            name,
            source: "SAMPLE",
            publicKey: repository.id,
            defaultBranch: repository.branch,
            snapshots: { create: approved[revision] },
          },
          select,
        }),
      );
    },
    async change(id: string, input: unknown) {
      const patch = change.parse(input);
      return present(
        await db.repository.update({
          where: owned(id),
          data: "name" in patch ? { name: patch.name } : { lastOpenedAt: new Date() },
          select,
        }),
      );
    },
    async remove(id: string) {
      await db.repository.delete({ where: owned(id), select: { id: true } });
    },
    async snapshots(id: string, p: Page) {
      const rows = await db.repositorySnapshot.findMany({
        where: { repositoryId: id, repository: { ownerId } },
        select: selectSnapshot,
        orderBy: [{ analyzedAt: "desc" }, { id: "desc" }],
        take: p.limit + 1,
        skip: p.offset,
      });
      if (!rows.length)
        await db.repository.findUniqueOrThrow({ where: owned(id), select: { id: true } });
      return page(rows.map(describe), p);
    },
    async add(id: string, input: unknown) {
      if (!repository || !approved) throw new Failure(400, "INVALID_INPUT");
      const { revision } = approval.parse(input);
      const row = await db.repository.update({
        where: { ...owned(id), publicKey: repository.id, source: "SAMPLE" },
        data: { updatedAt: new Date(), snapshots: { create: approved[revision] } },
        select,
      });
      return present(row);
    },
  };
}
export async function readPreferences(db: PrismaClient, userId: string) {
  const data = await db.userPreferences.findUnique({
    where: { userId },
    omit: { userId: true, createdAt: true, updatedAt: true },
  });
  if (!data) return null;
  const result = preferences.safeParse(data);
  if (!result.success) throw new Failure(503, "PREFERENCES_UNAVAILABLE");
  return result.data;
}
export async function savePreferences(db: PrismaClient, userId: string, input: unknown) {
  const data = preferences.parse(input);
  await db.userPreferences.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
  return data;
}
