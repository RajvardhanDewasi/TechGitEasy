import { it, expect } from "vitest";
import { A, B } from "../fixtures/legacy/sample/repository";
import { documents, reports, generate } from "../fixtures/legacy/sample/documents";
import { quality } from "../fixtures/legacy/sample/quality";
it("generates sample documents with revision and unresolved evidence", () => {
  for (const name of [...documents, ...reports])
    for (const s of [A, B]) {
      const result = generate(name, s, "value");
      expect(result.markdown).toContain("Snapshot " + s.revision);
      expect(result.markdown).toContain("src/plugins/quote.ts:5");
      expect(result.markdown).toContain("Limitations");
    }
  expect(generate("Test recommendations", B, "value", true).markdown).not.toContain("fee.test");
});
it("counts guards separately from unbranched functions", () => {
  const { scores, groups } = quality(A);
  expect(scores.find((x) => x.n.id === "value")?.score).toBe(2);
  expect(scores.find((x) => x.n.id === "label")?.score).toBe(1);
  expect(groups).toHaveLength(1);
});
