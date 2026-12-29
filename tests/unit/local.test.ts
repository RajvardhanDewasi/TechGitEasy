import "fake-indexeddb/auto";
import Dexie from "dexie";
import { it, expect, afterEach } from "vitest";
import { repository, A } from "../fixtures/legacy/sample/repository";
import { localWorkspace, storageMessage } from "@/storage/local";
const guest = localWorkspace("guest"),
  alice = localWorkspace("user:alice"),
  bob = localWorkspace("user:bob");
const key = repository.id;
afterEach(async () => {
  await Dexie.delete("TechGitEasy");
});
it("does not create a workspace on discovery and rolls duplicate file writes back", async () => {
  expect(await guest.listLocalRepositories()).toEqual([]);
  expect(await Dexie.exists("TechGitEasy")).toBe(false);
  const broken = structuredClone(repository);
  broken.snapshots.B.files.push(A.files[0]!);
  await expect(guest.createLocalRepository(broken, "Copy")).rejects.toThrow();
  expect((await guest.getStorageUsage()).snapshots).toBe(0);
  expect(await guest.listLocalRepositories()).toEqual([]);
  expect(storageMessage(new DOMException("full", "QuotaExceededError"))).toContain("full");
  expect(storageMessage(new DOMException("blocked", "VersionError"))).toContain("upgrade");
});
it("round trips snapshots, report, history and label under isolated scopes", async () => {
  await guest.createLocalRepository(repository, "Guest");
  await alice.createLocalRepository(repository, "A copy");
  await alice.updateLocalRepository(key, { name: "New name" });
  await alice.updateLocalRepository(key, { open: "B" });
  expect(await localWorkspace("user:alice").getLocalRepository(key)).toMatchObject({
    name: "New name",
    lastOpenedAt: expect.any(Number),
  });
  expect(await alice.getSnapshot(key, "A")).toMatchObject({
    files: A.files,
    links: A.links,
    symbols: A.symbols,
  });
  expect(await guest.getSourceFile(key, "A", A.files[0]!.path)).toEqual(A.files[0]);
  await alice.saveReport(key, "A", "Tests", "sample");
  expect(await bob.getReports()).toHaveLength(0);
  await expect(bob.getSnapshot(key, "A")).rejects.toThrow(/missing/);
  await alice.clearLocalWorkspace("analysis");
  expect(await alice.getSnapshot(key, "A")).toMatchObject({
    files: A.files,
    cached: false,
    links: [],
    symbols: [],
  });
  expect(await alice.getReports(key)).toHaveLength(1);
  await alice.deleteLocalRepository(key);
  expect(await alice.getStorageUsage()).toMatchObject({
    categories: [],
    reports: 0,
    snapshots: 0,
  });
  expect(await guest.getStorageUsage()).toMatchObject({ snapshots: 2 });
  await guest.clearLocalWorkspace("workspace");
  expect(await guest.listLocalRepositories()).toHaveLength(0);
});
it("rejects stale, corrupt and evicted records", async () => {
  await guest.createLocalRepository(repository, "Copy");
  const db = new Dexie("TechGitEasy");
  await db.open();
  await db.table("snapshots").update(["guest", key, "A"], { version: "obsolete" });
  await expect(guest.getSnapshot(key, "A")).rejects.toThrow(/version/);
  await db.table("repositories").update(["guest", key], { name: null });
  await expect(guest.listLocalRepositories()).rejects.toThrow();
  db.close();
  await Dexie.delete("TechGitEasy");
  await expect(guest.getSnapshot(key, "B")).rejects.toThrow(/evicted/);
});
