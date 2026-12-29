import { it, expect } from "vitest";
import { A, B, entity, fileOf, imports, excerpt } from "../fixtures/legacy/sample/repository";
import { cycles, trace } from "../fixtures/legacy/sample/paths";
it("matches both frozen inventories, edge sites and cycles", () => {
  for (const s of [A, B]) {
    const count = s === A ? 12 : 11;
    expect(s.files).toHaveLength(count + 3);
    expect(imports(s)).toHaveLength(count);
    expect(s.links.filter((e) => e.type === "CALLS")).toHaveLength(count);
    expect(cycles(s)).toEqual([["f-left", "f-right"]]);
    expect(new Set(s.nodes.map((n) => n.id)).size).toBe(s.nodes.length);
    for (const e of s.links) {
      expect(entity(s, e.to)).toBeDefined();
      expect(fileOf(s, e.from).code.split("\n")[e.line - 1]?.trim()).toBeTruthy();
    }
    expect(trace(s.links, "value").map((h) => [h.id, h.path.length, h.inferred])).toEqual([
      ["summary", 1, false],
      ["valueTest", 1, false],
      ["controller", 2, false],
      ["summaryTest", 2, false],
      ["route", 3, false],
      ["ui", 4, true],
    ]);
    expect(trace(s.links, "left").map((h) => h.id)).toEqual(["right"]);
  }
  expect(excerpt(B, "round")).toContain("Math.round");
  expect(excerpt(A, "fee")).toContain("legacyFee");
});
