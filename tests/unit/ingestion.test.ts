import "fake-indexeddb/auto";
import { buildGraph } from "@/analysis/graph/build";
import { it, expect, vi, afterEach } from "vitest";
import { archive, fixture } from "../archive";
import { unzip } from "@/ingestion/zip";
import { scan, checkPaths, category } from "@/ingestion/scan";
import { analyze } from "@/ingestion/analyze";
import { preview, parseAddress, github } from "@/ingestion/github";
import { localWorkspace } from "@/storage/local";
import { analyze as semantic } from "@/analysis/semantic/engine";
import { input } from "@/analysis/semantic/model";
it("publishes a complete scoped semantic cache or retains the previous result", async () => {
  const p = await build({ "index.ts": "export function f(){};f()" });
  const db = localWorkspace("user:semantic");
  await db.saveImport(p, signal);
  const r = semantic(input(p.meta, p.files));
  r.graph = buildGraph(r);
  await db.saveSemantic(r, signal);
  await expect(
    db.saveSemantic({ ...r, graph: { ...r.graph, snapshot: "wrong" } }, signal),
  ).rejects.toThrow();
  await expect(db.readSemantic(p.meta)).resolves.toEqual(r);
  const editor = await db.saveEditor(p.meta, { tabs: ["a.ts"] });
  expect(await db.readEditor(p.meta)).toEqual({ tabs: ["a.ts"] });
  expect(await db.readEditor({ ...p.meta, snapshot: "other" })).toBeNull();
  expect(await localWorkspace("guest").editorLink(editor)).toBeNull();
  expect((await db.editorLink(editor))?.snapshot).toBe(p.meta.snapshot);
  await expect(db.saveEditor({ ...p.meta, manifest: "stale" }, {})).rejects.toThrow();
  await db.saveImpact(r, undefined, "file-depth-2", { ok: true }, signal);
  expect(await db.readImpact(r.repo, "file-depth-2")).toEqual({ ok: true });
  expect(await db.readImpact(r.repo, "file-depth-3")).toBeNull();
  expect(await localWorkspace("guest").readImpact(r.repo, "file-depth-2")).toBeNull();
  await expect(db.saveImpact(r, undefined, "bad", {}, AbortSignal.abort())).rejects.toThrow();
  await db.saveSemantic(r, signal);
  expect(await db.readImpact(r.repo, "file-depth-2")).toBeNull();
  const token = await db.saveMap(r, { viewport: { x: 1, y: 2, zoom: 1 } });
  expect((await db.readMap(p.meta))?.token).toBe(token);
  expect(await localWorkspace("guest").mapLink(token)).toBeNull();
  expect((await db.mapLink(token))?.snapshot).toBe(p.meta.snapshot);
  await expect(db.saveMap({ ...r, completed: r.completed + 1 }, {})).rejects.toThrow();
  await expect(db.readSemantic({ ...p.meta, manifest: "other" })).resolves.toBeNull();
  await expect(localWorkspace("guest").readSemantic(p.meta)).resolves.toBeNull();
  await expect(
    db.saveSemantic({ ...r, symbols: [...r.symbols, ...r.symbols] }, signal),
  ).rejects.toThrow();
  await expect(db.saveSemantic(r, AbortSignal.abort())).rejects.toThrow();
  await expect(db.readSemantic(p.meta)).resolves.toEqual(r);
  await db.clearLocalWorkspace("analysis");
  expect(await db.readSemantic(p.meta)).toBeNull();
  expect(await db.mapLink(token)).toBeNull();
  expect((await db.openImport(p.meta.repo, p.meta.snapshot)).files).toHaveLength(1);
  await db.deleteLocalRepository(p.meta.repo);
});
const signal = new AbortController().signal,
  noop = () => {};
const extract = (data: Buffer, token = signal) =>
  unzip(new Blob([new Uint8Array(data)]), token, noop);
const build = async (entries: Record<string, string> = fixture) =>
  analyze(
    await scan(await extract(await archive(entries)), noop),
    { source: "ZIP", name: "lab" },
    performance.now(),
    noop,
  );
afterEach(() => vi.unstubAllGlobals());
it("normalizes GitHub shorthand and slash branches", () => {
  expect(parseAddress(" https://github.com/a/b.git/tree/topic/test/ ")).toMatchObject({
    ref: "topic/test",
    repo: "b",
  });
  expect(parseAddress("a/b").url).toBe("https://github.com/a/b");
  expect(() => parseAddress("https://evil.test/o/r")).toThrow();
});
const hash = "a".repeat(40);
function mock(truncated = false) {
  const request = vi.fn(async (url: string) => {
    if (url.includes("raw."))
      return url.endsWith("bad.ts") ? new Response(null, { status: 404 }) : new Response("ok");
    return Response.json(
      url.includes("commits/")
        ? { sha: hash, commit: { tree: { sha: hash } } }
        : url.includes("branches?")
          ? []
          : url.includes("trees/")
            ? {
                truncated,
                tree: ["a.ts", "bad.ts", ".env"].map((path, i) => ({
                  path,
                  type: "blob",
                  mode: "100644",
                  size: 2,
                  sha: String(i).repeat(40),
                })),
              }
            : { private: false, default_branch: "topic/test", size: 40, updated_at: "today" },
    );
  });
  vi.stubGlobal("fetch", request);
  return request;
}
it("pins the default branch, skips secrets and records partial retrieval", async () => {
  const req = mock(),
    info = await preview("o/r", "", signal);
  expect(info.ref).toBe("topic/test");
  const files = await github(info, signal, noop);
  expect(req.mock.calls.map((c) => c[0])).toContain(
    "https://raw.githubusercontent.com/o/r/" + hash + "/a.ts",
  );
  expect(files[1]?.skip).toMatch(/failed/);
  expect(req).toHaveBeenCalledTimes(6);
});
it("rejects truncated trees, cancellation and quota failures", async () => {
  mock(true);
  const info = await preview("o/r", "", signal);
  await expect(github(info, signal, noop)).rejects.toThrow(/truncated/);
  await expect(github(info, AbortSignal.abort(), noop)).rejects.toThrow();
  for (const status of [403, 404, 429]) {
    vi.stubGlobal("fetch", async () => new Response(null, { status }));
    await expect(preview("o/r", "", signal)).rejects.toThrow();
  }
});
it("rejects path collisions, traversal, unsafe Windows paths and over-deep trees", () => {
  const paths = (...paths: string[]) =>
    checkPaths(paths.map((path) => ({ path, directory: false })));
  expect(paths("源\\index.js")).toEqual(["源/index.js"]);
  for (const p of ["../x", "/absolute", "C:\\file", "x//y", "a/".repeat(51) + "f"])
    expect(() => paths(p)).toThrow();
  expect(() => paths("a/B", "a\\b")).toThrow();
  expect(() => paths(...Array(5001).fill("x"))).toThrow();
  for (const path of [
    "node_modules/x.js",
    ".env.example",
    "lib/credentials.json",
    "bundle.min.js",
    "file.zip",
    "a.png",
  ])
    expect(category(path).skip).toBeTruthy();
});
it("validates ZIP bounds, corruption, empty input and cancellation", async () => {
  for (const data of [
    Buffer.from("invalid"),
    await archive({}),
    Buffer.alloc(25000001),
    await archive({ "big.js": "x".repeat(500001) }),
  ])
    await expect(extract(data)).rejects.toThrow();
  await expect(extract(await archive(fixture), AbortSignal.abort())).rejects.toThrow();
});
it("handles Unicode, empty files, manifests and monorepos without execution", async () => {
  const p = await build({
    ...fixture,
    "lab/pkg/package.json": '{"dependencies":{"pg":"8"}}',
    "lab/other/package.json": "invalid",
    "lab/schema.prisma": "",
    "lab/名.ts": "",
    "lab/binary.js": "\0bad",
    "lab/archive.zip": "ignored",
  });
  expect(p.meta.skips).toHaveLength(4);
  expect(p.meta.technologies.map((t) => t.name)).toEqual(
    expect.arrayContaining([
      "Next.js",
      "React",
      "Express.js",
      "Prisma",
      "PostgreSQL client",
      "Vitest",
    ]),
  );
  expect(p.meta.warnings).toHaveLength(1);
  expect(p.root.count).toBe(6);
  expect(p.files.find((f) => f.path === "src/main.ts")?.lines).toBe(2);
  expect(p.files.find((f) => f.name === "名.ts")?.lines).toBe(0);
});
it("keeps old snapshots, rejects duplicates and aborts without publishing", async () => {
  const db = localWorkspace("guest"),
    other = localWorkspace("user:other"),
    p = await build(),
    { repo, snapshot } = p.meta;
  await expect(db.saveImport(p, AbortSignal.abort())).rejects.toThrow();
  expect(await db.listImports()).toEqual([]);
  expect(await db.saveImport(p, signal)).toBe(true);
  expect(await db.saveImport(p, signal)).toBe(false);
  await db.saveImport(await build({ ...fixture, "lab/src/main.ts": "changed" }), signal);
  expect((await db.listImports())[0]?.history).toHaveLength(2);
  expect(await other.listImports()).toEqual([]);
  expect((await db.openImport(repo, snapshot)).files).toHaveLength(2);
  await db.deleteLocalRepository(repo);
  await expect(db.openImport(repo, snapshot)).rejects.toThrow();
});
it("keeps standalone files, ignores nested archives and hashes in path order", async () => {
  expect((await extract(await archive({ "index.js": "ok" })))[0]?.path).toBe("index.js");
  const data = new TextEncoder().encode("line\r\n\r\nlast");
  const items = [
    { path: "a.ts", data },
    { path: "b.jsx", data },
    { path: "a.json", data: new Uint8Array([255]) },
  ];
  const a = await scan(items, noop),
    b = await scan([...items].reverse(), noop);
  expect(a.manifest).toBe(b.manifest);
  expect(a.files[0]).toMatchObject({ lines: 3, blank: 1 });
  expect(a.skips[0]?.reason).toMatch(/UTF/);
  for (const ext of ["js", "jsx", "mjs", "cjs", "ts", "tsx", "mts", "cts"])
    expect(category("lib/x." + ext).kind).toBe("Source");
  expect(
    analyze(a, { source: "ZIP", name: "plain" }, performance.now(), noop).meta.packages,
  ).toEqual([]);
});
it("enforces the file ceiling and stops during extraction", async () => {
  const items = Array.from({ length: 501 }, (_, n) => ({
    path: n + ".js",
    data: new Uint8Array(),
  }));
  await expect(scan(items, noop)).rejects.toThrow(/limit/);
  const control = new AbortController();
  await expect(
    unzip(new Blob([new Uint8Array(await archive(fixture))]), control.signal, () =>
      control.abort(),
    ),
  ).rejects.toThrow();
});
it("counts discarded bytes, verifies checksums and rejects links and duplicate ZIP paths", async () => {
  const bytes = await archive({
    "wrapper/src/index.js": "ok",
    "wrapper/node_modules/vendor.js": "ignored",
  });
  let expanded = 0;
  const items = await unzip(new Blob([new Uint8Array(bytes)]), signal, (_n, _t, b) => {
    expanded = b;
  });
  expect(expanded).toBe(9);
  expect(items.find((f) => f.path.includes("vendor"))?.data).toBeUndefined();
  const central = bytes.indexOf(Buffer.from([80, 75, 1, 2]));
  expect(central).toBeGreaterThan(0);
  const corrupted = Buffer.from(bytes);
  corrupted.writeUInt32LE(0, central + 16);
  await expect(extract(corrupted)).rejects.toThrow();
  const link = Buffer.from(bytes);
  link.writeUInt32LE(0xa1ff0000, central + 38);
  await expect(extract(link)).rejects.toThrow();
  await expect(extract(await archive({ "x/App.ts": "a", "x/app.ts": "b" }))).rejects.toThrow();
});
it("keeps a 500 KB file and distinguishes content changes from line ending normalization", async () => {
  const large = await archive({ "root/file.ts": "a".repeat(500000) });
  expect((await extract(large))[0]?.data?.byteLength).toBe(500000);
  const source = (code: string) =>
    scan([{ path: "x.js", data: new TextEncoder().encode(code) }], noop);
  const a = await source("a\nb"),
    b = await source("a\r\nb");
  expect(a.files[0]?.id).toBe(b.files[0]?.id);
  expect(a.manifest).not.toBe(b.manifest);
  expect(b.files[0]?.code).toBe("a\r\nb");
});
