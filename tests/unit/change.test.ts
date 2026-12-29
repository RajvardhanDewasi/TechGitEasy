import { it, expect } from "vitest";
import { A, B } from "../fixtures/legacy/sample/repository";
import { changes, rank, changeIds, comparisonText } from "../fixtures/legacy/sample/change";
import { trace } from "../fixtures/legacy/sample/paths";
it("ranks direct, indirect, import-only and unrelated tests", () => {
  expect(rank(A, ["value"]).map((r) => [r.file.id, r.priority])).toEqual([
    ["f-valueTest", "High"],
    ["f-summaryTest", "Medium"],
    ["f-feeTest", "Low"],
    ["f-labelTest", "Low"],
    ["f-loginTest", "Unknown"],
  ]);
  expect(trace(A.links, "value", true, 1)).toHaveLength(2);
  expect(trace(A.links, "f-value")).toHaveLength(7);
});
it("retains the deleted helper and separates both versions", () => {
  expect(
    changes
      .filter((c) => c.kind === "File")
      .map((c) => c.status)
      .sort(),
  ).toEqual(["Deleted", "Modified", "Modified"]);
  expect(changeIds(A).sort()).toEqual(["fee", "feeTest", "summary", "value"]);
  expect(changeIds(B).sort()).toEqual(["round", "summary", "value"]);
  expect(rank(B, changeIds(B)).map((r) => r.priority)).toEqual([
    "High",
    "High",
    "Low",
    "Unknown",
  ]);
  expect(comparisonText()).toContain("src/domain/portfolio.ts:4");
  expect(comparisonText()).toContain("src/services/summary.ts:8");
});
