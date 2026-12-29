import { validGraph } from "@/analysis/graph/build";
import { version as importVersion, type Project, type Meta } from "@/ingestion/analyze";
export type Imported = {
  analysisCached?: boolean;
  repo: string;
  name: string;
  lastOpenedAt: number;
  history: Array<
    Pick<
      Meta,
      "snapshot" | "time" | "origin" | "accepted" | "bytes" | "partial" | "manifest"
    > & { primary: string; stack: string[] }
  >;
};
const display = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[^\\/\p{Cc}\p{Cf}]+$/u);
import { engine, type Result, type Identity } from "@/analysis/semantic/model";
import Dexie from "dexie";
import { z } from "zod";
import { analysisVersion, label, counts } from "@/lib/metadata";
import type { Repository, Snapshot } from "@/analysis/sample/repository";
const dbName = "TechGitEasy";
const parent = "scope, [scope+repo]";
const children = parent + ", [scope+repo+revision]";
const key = "[scope+repo+revision+id], " + children;
function connect() {
  const db = new Dexie(dbName);
  db.version(1).stores({
    repositories: "[scope+repo], scope, [scope+lastOpenedAt]",
    snapshots: "[scope+repo+revision], " + parent,
    files: key + ", &[scope+repo+revision+path]",
    symbols: key + ", [scope+repo+revision+file]",
    edges: key + ", [scope+repo+revision+from], [scope+repo+revision+to]",
    summaries: "[scope+repo+revision], " + parent,
    reports: key,
    coverage: key,
    answers: key + ", [scope+expires]",
    history: key + ", [scope+time]",
  });
  db.version(2).stores({
    imports: "[scope+repo], scope, [scope+lastOpenedAt]",
    versions: "[scope+repo+snapshot], " + parent,
    texts: "[scope+repo+snapshot+path], " + parent + ", [scope+repo+snapshot]",
  });
  const group = parent + ", [scope+repo+snapshot]";
  db.version(3).stores({
    semantic: "[scope+repo+snapshot], " + parent + ", [scope+version]",
    declarations:
      "[scope+repo+snapshot+id], " +
      group +
      ", [scope+repo+snapshot+file], [scope+repo+snapshot+kind], [scope+repo+snapshot+qualified]",
    usages:
      "[scope+repo+snapshot+order], " +
      group +
      ", [scope+repo+snapshot+target], [scope+repo+snapshot+file]",
  });
  db.version(4).stores({ maps: "[scope+repo+snapshot], " + parent + ", &[scope+token]" });
  db.version(5).stores({ editors: "[scope+repo+snapshot], " + parent + ", &[scope+token]" });
  db.version(6).stores({ impacts: "[scope+repo+key], " + parent + ", [scope+repo+snapshot]" });
  db.version(7).stores({ chats: "[scope+repo+snapshot], " + parent });
  db.version(8).stores({ documents: "[scope+repo+snapshot], " + parent });
  db.version(9).stores({ reading: "[scope+repo+snapshot], " + parent });
  return db;
}
const id = z.string().regex(/^[\w-]{1,128}$/);
const row = z.object({
  repo: id,
  name: label,
  lastOpenedAt: z.number().nonnegative(),
  createdAt: z.number().nonnegative(),
});
const revision = z.enum(["A", "B"]);
const saved = z.object({
  repo: id,
  revision,
  version: z.string(),
  fileCount: z.int().positive(),
  cached: z.boolean(),
});
const file = z.object({
  id,
  path: z
    .string()
    .min(1)
    .max(512)
    .refine((p) => !/(^\/|\\|:|(^|\/)\.\.?($|\/))/.test(p)),
  code: z.string().max(500000),
  language: z.string(),
  test: z.boolean(),
});
const symbol = z.object({
  id,
  file: id,
  name: z.string(),
  kind: z.enum([
    "Function",
    "Test",
    "Component",
    "Route",
    "Model",
    "Constant",
    "File",
    "Class",
  ]),
  line: z.int().positive(),
  end: z.int().positive(),
});
const relation = z.object({
  from: id,
  to: id,
  line: z.int().positive(),
  type: z.enum(["IMPORTS", "CALLS", "HANDLED_BY", "REQUESTS", "READS_FROM"]),
  reason: z.string(),
  inferred: z.boolean(),
});
const report = z.object({
  id,
  repo: id,
  revision,
  title: z.string().min(1).max(120),
  markdown: z.string().max(1000000),
  version: z.string(),
});
export type LocalRepository = z.infer<typeof row> & { snapshots: z.infer<typeof saved>[] };
type Revision = Snapshot["revision"];
type Store = ReturnType<typeof connect>;
const analysis = [
  "impacts",
  "maps",
  "semantic",
  "declarations",
  "usages",
  "symbols",
  "edges",
  "summaries",
  "coverage",
  "answers",
];
class StorageIssue extends Error {}
export function storageMessage(error: unknown) {
  if (error instanceof StorageIssue) return error.message;
  const code = error instanceof Error ? error.name : "";
  if (code === "QuotaExceededError")
    return "Browser storage is full. Free space and try again.";
  if (["VersionError", "UpgradeError", "BlockedError"].includes(code))
    return "Storage upgrade blocked. Close other tabs and reload.";
  if (code === "ZodError")
    return "A saved record is invalid. Remove affected local data and save again.";
  if (code === "ConstraintError")
    return "A local copy already exists or contains duplicate entries.";
  return "Browser storage unavailable. Check site permissions or use the in-memory demo.";
}
// Each transaction is confined to one partition. Never create a database during discovery.
export function localWorkspace(partition: string) {
  const scope = z
    .string()
    .regex(/^(guest|user:[\w-]{1,128})$/)
    .parse(partition);
  async function run<T>(
    mode: "r" | "rw",
    fn: (db: Store) => Promise<T>,
    empty?: T,
  ): Promise<T> {
    const db = connect();
    try {
      if (!globalThis.indexedDB)
        throw new StorageIssue("IndexedDB unavailable. You can still use the demo.");
      if (mode === "r" && !(await Dexie.exists(dbName))) {
        if (empty !== undefined) return empty;
        throw new StorageIssue("Local copy missing or evicted. Save it again.");
      }
      const blocked = new Promise<never>((_, reject) => {
        db.on("blocked", () =>
          reject(new StorageIssue("Storage upgrade blocked. Close other tabs and reload.")),
        );
      });
      await Promise.race([db.open(), blocked]);
      return await db.transaction(mode, db.tables, () => fn(db));
    } finally {
      db.close();
    }
  }
  const scoped = (db: Store, store: string) => db.table(store).where("scope").equals(scope);
  async function requireRepo(db: Store, repo: string) {
    const data = await db.table("repositories").get([scope, id.parse(repo)]);
    if (!data) throw new StorageIssue("Local copy missing or evicted. Save it again.");
    return row.parse(data);
  }
  async function requireSnapshot(db: Store, repo: string, rev: Revision) {
    const data = await db.table("snapshots").get([scope, id.parse(repo), revision.parse(rev)]);
    if (!data) throw new StorageIssue("Snapshot missing. Save the local copy again.");
    const meta = saved.parse(data);
    if (meta.version !== analysisVersion)
      throw new StorageIssue("Snapshot version changed. Remove the old copy and save again.");
    return meta;
  }
  async function list(db: Store) {
    const repos = row.array().parse(await scoped(db, "repositories").toArray());
    const snaps = saved.array().parse(await scoped(db, "snapshots").toArray());
    return repos.map((r) => ({ ...r, snapshots: snaps.filter((s) => s.repo === r.repo) }));
  }
  // The small reviewed fixture fits one transaction. Any failed child insert aborts it all.
  async function insert(db: Store, repo: string, s: Snapshot) {
    const ref = { scope, repo, revision: revision.parse(s.revision) };
    const summary = counts(s);
    const files = file.array().min(1).max(500).parse(s.files);
    const symbols = symbol.array().parse(s.symbols);
    const links = relation.array().parse(s.links);
    const paths = new Set(files.map((f) => f.id)),
      ids = new Set([...paths, ...symbols.map((n) => n.id)]);
    if (
      symbols.some((n) => !paths.has(n.file) || n.end < n.line) ||
      links.some((e) => !ids.has(e.from) || !ids.has(e.to))
    )
      throw new StorageIssue("Missing snapshot references.");
    await db.table("files").bulkAdd(files.map((f, order) => ({ ...f, ...ref, order })));
    await db.table("symbols").bulkAdd(symbols.map((n, order) => ({ ...n, ...ref, order })));
    await db.table("edges").bulkAdd(links.map((e, id) => ({ ...e, ...ref, id })));
    await db.table("summaries").add({ ...summary, ...ref });
    await db
      .table("snapshots")
      .add({ ...ref, fileCount: files.length, cached: true, version: analysisVersion });
  }
  async function read(db: Store, repo: string, rev: Revision) {
    const meta = await requireSnapshot(db, repo, rev);
    const records = (name: string) =>
      db.table(name).where("[scope+repo+revision]").equals([scope, repo, rev]);
    const files = file.array().parse(await records("files").sortBy("order"));
    const symbols = symbol.array().parse(await records("symbols").sortBy("order"));
    const links = relation.array().parse(await records("edges").sortBy("id"));
    const summary = await db.table("summaries").get([scope, repo, rev]);
    if (
      files.length !== meta.fileCount ||
      (meta.cached &&
        (summary?.symbolCount !== symbols.length || summary?.dependencyCount !== links.length))
    )
      throw new StorageIssue("Incomplete snapshot. Remove the local copy and save again.");
    return { files, symbols, links, cached: meta.cached };
  }
  const getReports = (repo?: string) =>
    run(
      "r",
      async (db) =>
        report
          .array()
          .parse(
            await (
              repo
                ? db
                    .table("reports")
                    .where("[scope+repo]")
                    .equals([scope, id.parse(repo)])
                : scoped(db, "reports")
            ).toArray(),
          )
          .filter((r) => r.version === analysisVersion),
      [],
    );
  return {
    reading: (r: Result, paths?: string[]) =>
      run<string[]>("rw", async (db) => {
        const { repo, snapshot } = r,
          pk = [scope, repo, snapshot];
        const table = db.table("reading");
        if (!paths)
          return z
            .array(z.string())
            .max(500)
            .parse((await table.get(pk))?.paths ?? []);
        if (!(await db.table("versions").get(pk))) throw Error("Missing snapshot");
        if (paths.length) await table.put({ scope, repo, snapshot, paths });
        else await table.delete(pk);
        return paths;
      }),
    readDocuments: (repo: string, snapshot: string) =>
      run<unknown>(
        "r",
        async (db) => (await db.table("documents").get([scope, repo, snapshot]))?.entries ?? [],
        [],
      ),
    writeDocuments: (
      r: Result,
      entries: { title: string; md: string; time: number; order: number[] }[],
    ) =>
      run("rw", async (db) => {
        const { repo, snapshot } = r,
          pk = [scope, repo, snapshot];
        const version = await db.table("versions").get(pk);
        if (!entries.length) return db.table("documents").delete(pk);
        if (
          version?.meta.manifest !== r.manifest ||
          version.graphTime !== r.completed ||
          entries.length > 10 ||
          entries.some((e) => e.md.length > 1000000)
        )
          throw Error("Invalid revision");
        await db.table("documents").put({ scope, repo, snapshot, entries });
      }),
    readChats: (repo: string, snapshot: string) =>
      run<unknown>(
        "r",
        async (db) => (await db.table("chats").get([scope, repo, snapshot]))?.data ?? null,
        null,
      ),
    saveChats: (repo: string, snapshot: string, data: unknown) =>
      run("rw", async (db) => {
        const pk = [scope, repo, snapshot];
        if (!data) return db.table("chats").delete(pk);
        if (repo !== "reviewed-sample" && !(await db.table("versions").get(pk)))
          throw Error("Missing snapshot");
        await db.table("chats").put({ scope, repo, snapshot, data });
      }),
    readImpact: (repo: string, key: string) =>
      run<unknown>(
        "r",
        async (db) => (await db.table("impacts").get([scope, repo, key]))?.data ?? null,
        null,
      ),
    saveImpact: (
      head: Result,
      base: Result | undefined,
      key: string,
      data: unknown,
      signal: AbortSignal,
    ) =>
      run("rw", async (db) => {
        const { repo, snapshot } = head;
        signal.throwIfAborted();
        const tx = Dexie.currentTransaction!,
          stop = () => tx.abort();
        signal.addEventListener("abort", stop, { once: true });
        try {
          for (const side of [head, base]) {
            if (!side) continue;
            const version = await db.table("versions").get([scope, repo, side.snapshot]);
            if (
              side.repo !== repo ||
              version?.graphTime !== side.completed ||
              version.meta.manifest !== side.manifest
            )
              throw new StorageIssue("Reopen the latest analysis.");
          }
          const table = db.table("impacts");
          const rows = await table
            .where("[scope+repo+snapshot]")
            .equals([scope, repo, snapshot])
            .primaryKeys();
          if (rows.length >= 16 && !(await table.get([scope, repo, key])))
            await table.delete(rows[0]!);
          await table.put({ scope, repo, snapshot, base: base?.snapshot, key, data });
          signal.throwIfAborted();
        } finally {
          signal.removeEventListener("abort", stop);
        }
      }),
    editorLink: (token: string) =>
      run<{ repo: string; snapshot: string } | null>(
        "r",
        async (db) => {
          const item = await db
            .table("editors")
            .where("[scope+token]")
            .equals([scope, z.uuid().parse(token)])
            .first();
          return item ? { repo: item.repo, snapshot: item.snapshot } : null;
        },
        null,
      ),
    readEditor: ({ repo, snapshot }: Pick<Identity, "repo" | "snapshot">) =>
      run<unknown>(
        "r",
        async (db) => (await db.table("editors").get([scope, repo, snapshot]))?.state ?? null,
        null,
      ),
    saveEditor: (
      { repo, snapshot, manifest }: Pick<Identity, "repo" | "snapshot" | "manifest">,
      state: unknown,
    ) =>
      run("rw", async (db) => {
        const pk = [scope, repo, snapshot],
          version = await db.table("versions").get(pk);
        if (!version || version.meta.manifest !== manifest)
          throw new StorageIssue("Reopen this snapshot.");
        const table = db.table("editors"),
          token: string = (await table.get(pk))?.token ?? crypto.randomUUID();
        await table.put({ scope, repo, snapshot, token, state });
        return token;
      }),
    mapLink: (token: string) =>
      run<{ repo: string; snapshot: string; completed: number } | null>(
        "r",
        async (db) => {
          const item = await db
            .table("maps")
            .where("[scope+token]")
            .equals([scope, z.uuid().parse(token)])
            .first();
          return item
            ? { repo: item.repo, snapshot: item.snapshot, completed: item.completed }
            : null;
        },
        null,
      ),
    readMap: ({ repo, snapshot }: Identity) =>
      run<{ token: string; completed: number; state: unknown } | null>(
        "r",
        async (db) => (await db.table("maps").get([scope, repo, snapshot])) ?? null,
        null,
      ),
    saveMap: ({ repo, snapshot, completed }: Result, state: unknown) =>
      run("rw", async (db) => {
        const pk = [scope, repo, snapshot];
        const source = await db.table("versions").get(pk);
        if (!source || source.graphTime !== completed)
          throw new StorageIssue("Reopen the latest analysis before saving the map.");
        const table = db.table("maps"),
          old = await table.get(pk);
        const token = old?.completed === completed ? old.token : crypto.randomUUID();
        await table.put({ scope, repo, snapshot, completed, state, token });
        return token as string;
      }),
    saveSemantic: (result: Result, signal: AbortSignal) =>
      run("rw", async (db) => {
        signal.throwIfAborted();
        const tx = Dexie.currentTransaction!;
        const stop = () => tx.abort();
        signal.addEventListener("abort", stop, { once: true });
        try {
          if (result.graph && !validGraph(result.graph, result))
            throw new StorageIssue("Invalid dependency graph.");
          const { repo, snapshot, symbols, refs, ...rest } = result;
          const group = { scope, repo, snapshot },
            pk = [scope, repo, snapshot];
          const source = await db.table("versions").get(pk);
          if (!source || source.meta.manifest !== result.manifest || result.version !== engine)
            throw new StorageIssue("Missing or outdated source.");
          for (const table of ["declarations", "usages"])
            await db.table(table).where("[scope+repo+snapshot]").equals(pk).delete();
          for (let i = 0; i < symbols.length; i += 500)
            await db.table("declarations").bulkAdd(
              symbols.slice(i, i + 500).map((s, j) => ({
                data: s,
                ...group,
                file: s.at.file,
                id: s.id,
                kind: s.kind,
                qualified: s.qualified,
                order: i + j,
              })),
            );
          for (let i = 0; i < refs.length; i += 500)
            await db.table("usages").bulkAdd(
              refs.slice(i, i + 500).map((r, j) => ({
                data: r,
                ...group,
                file: r.at.file,
                target: r.target,
                order: i + j,
              })),
            );
          await db
            .table("impacts")
            .where("[scope+repo]")
            .equals([scope, repo])
            .filter((row) => row.snapshot === snapshot || row.base === snapshot)
            .delete();
          await db.table("versions").update(pk, { graphTime: result.completed });
          await db.table("semantic").put({
            ...group,
            version: engine,
            rest,
            symbolCount: symbols.length,
            refCount: refs.length,
          });
          signal.throwIfAborted();
        } finally {
          signal.removeEventListener("abort", stop);
        }
      }),
    readSemantic: ({ repo, snapshot, manifest }: Identity) =>
      run<Result | null>(
        "r",
        async (db) => {
          const pk = [scope, repo, snapshot];
          const row = await db.table("semantic").get(pk);
          if (!row || row.version !== engine || row.rest?.manifest !== manifest) return null;
          const rows = async (name: string) =>
            (
              await db.table(name).where("[scope+repo+snapshot]").equals(pk).sortBy("order")
            ).map((item) => item.data);
          const symbols = await rows("declarations"),
            refs = await rows("usages");
          if (symbols.length !== row.symbolCount || refs.length !== row.refCount) return null;
          return { ...row.rest, repo, snapshot, symbols, refs };
        },
        null,
      ),
    listImports: () =>
      run<Imported[]>(
        "r",
        async (db) => {
          const rows: Imported[] = await scoped(db, "imports").toArray();
          if (!rows.length) return rows;
          // Only read index keys. Graph and source payloads stay on disk until opened.
          const keys = await db
            .table("semantic")
            .where("[scope+version]")
            .equals([scope, engine])
            .primaryKeys();
          const cached = new Set(keys.map((key) => JSON.stringify(key)));
          for (const row of rows)
            if (cached.has(JSON.stringify([scope, row.repo, row.history[0]?.snapshot])))
              row.analysisCached = true;
          return rows;
        },
        [],
      ),
    saveImport: (project: Project, signal: AbortSignal) =>
      run("rw", async (db) => {
        signal.throwIfAborted();
        const tx = Dexie.currentTransaction!;
        signal.addEventListener("abort", () => tx.abort(), { once: true });
        const { meta, root, files } = project;
        const { repo, snapshot, origin, time, accepted, bytes, partial, manifest } = meta;
        if (!accepted || files.length !== accepted || meta.version !== importVersion)
          throw new StorageIssue("Incomplete import.");
        const table = db.table("imports");
        const existing: Imported | undefined = await table.get([scope, repo]);
        if (existing?.history.some((h) => h.snapshot === snapshot)) return false;
        const summary = {
          snapshot,
          origin,
          time,
          accepted,
          bytes,
          partial,
          manifest,
          primary: meta.languages[0]?.language ?? "Unknown",
          stack: [...new Set(meta.technologies.map((t) => t.name))],
        };
        await db.table("texts").bulkAdd(files.map((f) => ({ ...f, scope, repo, snapshot })));
        await db.table("versions").add({ scope, repo, snapshot, meta, root });
        await table.put({
          scope,
          repo,
          name: existing?.name ?? display.parse(origin.name),
          lastOpenedAt: Date.now(),
          history: [summary, ...(existing?.history ?? [])],
        });
        signal.throwIfAborted();
        return true;
      }),
    openImport: (repo: string, snapshot: string) =>
      run<Project>("rw", async (db) => {
        const row = await db.table("versions").get([scope, repo, snapshot]);
        if (!row || row.meta.version !== importVersion)
          throw new StorageIssue("Missing or stale import. Import again.");
        const files: Project["files"] = await db
          .table("texts")
          .where("[scope+repo+snapshot]")
          .equals([scope, repo, snapshot])
          .toArray();
        if (
          files.length !== row.meta.accepted ||
          files.some((f) => typeof f.code !== "string" || typeof f.path !== "string")
        )
          throw new StorageIssue("Incomplete local copy.");
        await db.table("imports").update([scope, repo], { lastOpenedAt: Date.now() });
        return { meta: row.meta, root: row.root, files };
      }),
    renameImport: (repo: string, name: string) =>
      run("rw", async (db) =>
        db.table("imports").update([scope, repo], { name: display.parse(name) }),
      ),
    listLocalRepositories: () => run("r", list, []),
    getLocalRepository: (repo: string) => run("r", (db) => requireRepo(db, repo)),
    createLocalRepository: (input: Repository, name: string) =>
      run("rw", async (db) => {
        const repo = id.parse(input.id);
        await db
          .table("repositories")
          .add({ ...row.parse({ repo, name, lastOpenedAt: 0, createdAt: Date.now() }), scope });
        for (const rev of ["A", "B"] as const) {
          const snapshot = input.snapshots[rev];
          if (snapshot?.revision !== rev)
            throw new StorageIssue("Missing snapshot. Save a complete local copy.");
          await insert(db, repo, snapshot);
        }
      }),
    getSnapshot: (repo: string, rev: Revision) => run("r", (db) => read(db, repo, rev)),
    getSourceFile: (repo: string, rev: Revision, path: string) =>
      run("r", async (db) => {
        await requireSnapshot(db, repo, rev);
        return file.parse(
          await db
            .table("files")
            .where("[scope+repo+revision+path]")
            .equals([scope, repo, rev, path])
            .first(),
        );
      }),
    updateLocalRepository: (repo: string, action: { name: string } | { open: Revision }) =>
      run("rw", async (db) => {
        await requireRepo(db, repo);
        const time = Date.now();
        if ("open" in action) {
          await read(db, repo, action.open);
          await db
            .table("history")
            .put({ scope, repo, revision: action.open, id: "last", time });
        }
        await db
          .table("repositories")
          .update(
            [scope, repo],
            "name" in action ? { name: label.parse(action.name) } : { lastOpenedAt: time },
          );
      }),
    saveReport: (repo: string, rev: Revision, title: string, markdown: string) =>
      run("rw", async (db) => {
        await requireSnapshot(db, repo, rev);
        await db.table("reports").add({
          scope,
          ...report.parse({
            id: crypto.randomUUID(),
            repo,
            revision: rev,
            title,
            markdown,
            version: analysisVersion,
          }),
        });
      }),
    getReports,
    deleteLocalRepository: (repo: string) =>
      run("rw", async (db) => {
        for (const table of db.tables) {
          if (["imports", "repositories"].includes(table.name))
            await table.delete([scope, repo]);
          else await table.where("[scope+repo]").equals([scope, repo]).delete();
        }
      }),
    clearLocalWorkspace: (target: "analysis" | "reports" | "workspace") =>
      run("rw", async (db) => {
        const stores =
          target === "analysis"
            ? analysis
            : target === "reports"
              ? ["reports", "documents"]
              : db.tables.map((t) => t.name);
        for (const name of stores) await scoped(db, name).delete();
        if (target === "analysis") {
          await scoped(db, "snapshots").modify({ cached: false });
          await scoped(db, "versions").modify({ graphTime: undefined });
        }
      }),
    async getStorageUsage() {
      const empty = {
        repositories: [] as LocalRepository[],
        imports: [] as Imported[],
        snapshots: 0,
        reports: 0,
        categories: [] as string[],
      };
      const data = await run(
        "r",
        async (db) => {
          const categories: string[] = [];
          for (const name of [...analysis, "files", "history"])
            if (await scoped(db, name).count()) categories.push(name);
          return {
            repositories: await list(db),
            imports: (await scoped(db, "imports").toArray()) as Imported[],
            snapshots:
              (await scoped(db, "snapshots").count()) + (await scoped(db, "versions").count()),
            reports:
              (await scoped(db, "reports").count()) + (await scoped(db, "documents").count()),
            categories,
          };
        },
        empty,
      );
      const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
      return { ...data, usage: estimate?.usage, quota: estimate?.quota };
    },
  };
}
export type StorageUsage = Awaited<
  ReturnType<ReturnType<typeof localWorkspace>["getStorageUsage"]>
>;
