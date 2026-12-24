import { expect, test } from "vitest";
import { searchText } from "@/analysis/source-search";
import { cases } from "../fixtures/semantic";
import { createIndex } from "@/analysis/semantic";
import { analyze } from "@/analysis/semantic/engine";

test("aliased S7 resolves P2–5 and references return to S7 without matching a namesake", () => {
  const files = {
    ...cases.B,
    "another.ts": "export function calculatePortfolioValue(){}",
    "missing.ts": "unknown()",
  };
  const r = analyze({
    repo: "r",
    snapshot: "s",
    manifest: "m",
    partial: false,
    files: Object.entries(files).map(([path, code]) => ({ id: path, path, code })),
  });
  const index = createIndex(r);
  const s = index.atPosition("service.ts", 7, 8)!;
  expect(s.at).toMatchObject({ path: "src/domain/portfolio.ts", line: 2, endLine: 5 });
  expect(
    index.findReferences(s.id).some((x) => x.at.path === "service.ts" && x.at.line === 7),
  ).toBe(true);
  expect(index.atPosition("missing.ts", 1, 2)).toBeUndefined();
  expect(index.atPosition("service.ts", 7, 15)).toBeUndefined();
});
test("search boundaries use UTF-16 columns, literal punctuation and capped previews", () => {
  const query = {
    query: "calc",
    regex: false,
    word: true,
    exact: false,
    files: [{ path: "a", code: "calc_more\r\n😀 CALC()\r\ncalc()\n$calc\nλcalc" }],
  };
  expect(searchText(query).map((m) => [m.line, m.column])).toEqual([
    [2, 4],
    [3, 1],
  ]);
  expect(searchText({ ...query, exact: true })).toHaveLength(1);
  expect(searchText({ ...query, query: "calc(", word: false })).toHaveLength(2);
  expect(searchText({ ...query, query: "c.lc", regex: true })).toHaveLength(2);
  expect(() => searchText({ ...query, regex: true, query: "[" })).toThrow();
  expect(() => searchText({ ...query, query: "a".repeat(121) })).toThrow();
  expect(
    searchText({ ...query, files: [{ path: "a", code: "calc\n".repeat(300) }] }),
  ).toHaveLength(100);
});
