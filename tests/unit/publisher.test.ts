import "fake-indexeddb/auto";
import { expect, test } from "vitest";
import { archive } from "../archive";
import { unzip } from "@/ingestion/zip";
import { scan } from "@/ingestion/scan";
import { analyze } from "@/ingestion/analyze";
import { analyze as semantic } from "@/analysis/semantic/engine";
import { input } from "@/analysis/semantic/model";
import { buildGraph } from "@/analysis/graph/build";
import { measure } from "@/analysis/quality";
import { localWorkspace } from "@/storage/local";
import { generate, compose, templates } from "@/analysis/documents";
import { html, clean } from "@/analysis/doc-text";
import { diagram } from "@/analysis/doc-diagrams";
import { A, B } from "../fixtures/legacy/sample/repository";
const signal = new AbortController().signal,
  noop = () => {};
async function fixture(files: Record<string, string>) {
  const project = analyze(
    await scan(
      await unzip(new Blob([new Uint8Array(await archive(files))]), signal, noop),
      noop,
    ),
    { name: "demo", source: "ZIP" },
    performance.now(),
    noop,
  );
  const r = semantic(input(project.meta, project.files));
  r.graph = buildGraph(r);
  r.quality = measure(r);
  return { project, r };
}
test("reproducible documents reflect both real fixture revisions and omitted metadata", async () => {
  for (const s of [A, B]) {
    const data = await fixture(Object.fromEntries(s.files.map((f) => [f.path, f.code])));
    const book = generate({
      ...data,
      node: data.r.graph!.nodes.findIndex((x) => x.label === "calculatePortfolioValue"),
    });
    const title = "Consolidated technical report",
      md = compose(book, title, templates[title]!);
    expect(md).toContain("calculatePortfolioValue");
    expect(md.includes("legacyFee")).toBe(s === A);
    expect(md).toContain("Direct callback");
    expect(md).toContain("No supported evidence");
    expect(md).not.toMatch(/npm install|npm run/);
    expect(md).toContain(data.r.snapshot);
    expect(book.charts[5]!.mermaid).toContain("CALLS");
    expect(compose(book, title, templates[title]!)).toBe(md);
    expect(() => generate({ ...data, r: { ...data.r, snapshot: "other" } })).toThrow();
  }
});
test("actual scripts, classes, model fields and local history isolation", async () => {
  const { r, project } = await fixture({
    "package.json": JSON.stringify({
      name: "demo",
      packageManager: "pnpm@10.0.0",
      scripts: { lint: "unsafe body" },
    }),
    "schema.prisma": "model User {\n posts Post[]\n}\nmodel Post {\n id Int\n}",
    "lib.ts": "export class Cart { total() {return 3} }",
  });
  const book = generate({ r, project });
  const title = "Consolidated technical report",
    md = compose(book, title, templates[title]!);
  expect(md).toContain("pnpm run lint");
  expect(md).not.toContain("unsafe body");
  expect(md).toContain("Class Cart");
  expect(md).toContain("User.posts → Post");
  const db = localWorkspace("guest");
  await db.saveImport(project, signal);
  await db.saveSemantic(r, signal);
  const drafts = [{ title, md, time: 1, order: [0] }];
  await db.writeDocuments(r, drafts);
  expect(await db.readDocuments(r.repo, r.snapshot)).toEqual(drafts);
  expect(await db.readDocuments(r.repo, "other")).toEqual([]);
  expect(await localWorkspace("user:other").readDocuments(r.repo, r.snapshot)).toEqual([]);
  await db.clearLocalWorkspace("reports");
  expect(await db.readDocuments(r.repo, r.snapshot)).toEqual([]);
});
test("untrusted Markdown and graph labels stay inert, large diagrams are bounded", () => {
  const hostile =
    "<script>alert(1)</script>\n%%{init: x}\n![leak](https://example.org)\npassword = sensitive";
  expect(html(hostile)).not.toMatch(/<script|<img|example.org|sensitive/);
  expect(clean("-----BEGIN PRIVATE KEY-----\nleak\n-----END PRIVATE KEY-----")).not.toContain(
    "leak",
  );
  const chart = diagram(
    "Graph",
    Array.from({ length: 2000 }, (_, i) => ({
      from: hostile,
      to: "end",
      source: i + "/a",
      target: "lib/b",
      relation: "CALLS",
      inferred: true,
    })),
  );
  expect(chart.mermaid).toContain("18 shown / 2000");
  expect(chart.mermaid).toContain("-.->");
  expect(chart.svg).not.toContain("<script");
  const one = diagram("Graph", [
    { from: hostile, to: "x", relation: "IMPORTS", source: "a", target: "b", inferred: false },
  ]);
  expect(one.mermaid).not.toContain("%%{");
});

test("large repository keeps counts, bounds sections and groups module paths", async () => {
  const files = Object.fromEntries(
    Array.from({ length: 150 }, (_, i) => [
      "folder" + i + "/lib.ts",
      (i ? "import {f" + (i - 1) + "} from '../folder" + (i - 1) + "/lib';" : "") +
        "export function f" +
        i +
        "(){return " +
        (i ? "f" + (i - 1) + "()" : "1") +
        "}",
    ]),
  );
  const book = generate(await fixture(files));
  expect(book.header).toContain("150 accepted files");
  expect(book.parts[5]?.lines.at(-1)).toBe("Showing 120 of 150 records.");
  expect(book.charts[1]?.mermaid).toContain("18 shown / 149");
});
