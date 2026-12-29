import "fake-indexeddb/auto";
vi.mock("server-only", () => ({}));
import { topics } from "@/analysis/assistant/contract";
test("no imported or historical content is allowlisted for Gemini", () => {
  expect(topics).toHaveLength(0);
});
import { test, expect, vi } from "vitest";
import { retrieve } from "@/analysis/assistant/search";
import { analyze } from "@/analysis/semantic/engine";
import { buildGraph } from "@/analysis/graph/build";
import { A } from "../fixtures/legacy/sample/repository";
import { validate } from "@/analysis/assistant/contract";
import { localWorkspace } from "@/storage/local";
test("repository ranking and impact use actual call evidence", () => {
  const files = A.files,
    r = analyze({
      files,
      repo: "sample",
      snapshot: "A",
      manifest: "controlled",
      partial: false,
    });
  r.graph = buildGraph(r);
  const search = (question: string) => retrieve({ question, r, files });
  const hits = search("impact of calculatePortfolioValue");
  expect(hits[0]?.at.line).toBe(2);
  expect(
    hits.some(
      (h) =>
        h.at.line === 7 && h.at.path.endsWith("summary.ts") && h.reason.includes("Runtime"),
    ),
  ).toBe(true);
  expect(new Set(hits.map((h) => h.id)).size).toBe(hits.length);
  expect(search("routes.ts")[0]?.at.path).toContain("routes.ts");
  expect(search("zzzzmissing")).toEqual([]);
});
test("citation and abstention rules", () => {
  for (const refs of [[], ["wrong"], ["S1", "S1"]])
    expect(() =>
      validate({ text: "claim", references: refs, insufficient: false }, ["S1"]),
    ).toThrow();
  expect(validate({ text: "claim", references: [], insufficient: true }, []).text).toContain(
    "Insufficient",
  );
});
test("history isolated by owner and revision and erased separately", async () => {
  const a = localWorkspace("user:assistant");
  await a.saveChats("reviewed-sample", "a", ["thread"]);
  expect(await a.readChats("reviewed-sample", "a")).toEqual(["thread"]);
  expect(await a.readChats("reviewed-sample", "b")).toBeNull();
  expect(await localWorkspace("guest").readChats("reviewed-sample", "a")).toBeNull();
  await a.saveChats("reviewed-sample", "a", null);
  expect(await a.readChats("reviewed-sample", "a")).toBeNull();
});
