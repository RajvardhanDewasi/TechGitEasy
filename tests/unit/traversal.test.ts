import { describe, expect, it } from "vitest";
import { components, edges } from "@/components/landing/snapshot";
import { traceSnapshot, neighbors } from "@/components/landing/traversal";
import { widePaths, narrowPaths } from "@/components/landing/map-layout";

describe("TechGitEasy architecture", () => {
  it("follows incoming imports and the lazy module without reaching sibling calls", () => {
    const result = traceSnapshot("network");
    expect(result.direct).toEqual(["trace", "graphTest"]);
    expect(result.indirect).toEqual(["documents", "impactTest", "publisher", "inspect"]);
    expect(result.inferred).toEqual([]);
    expect(result.tests).toEqual(["graphTest", "impactTest"]);
    expect(result.distance.get("inspect")).toBe(4);
    expect(result.evidence.get("inspect")?.type).toBe("Lazy import");
    expect(result.evidence.get("trace")?.line).toBe(1);
    expect(neighbors("trace")).toEqual(
      new Set(["trace", "documents", "network", "build", "impactTest"]),
    );
  });
  it("recomputes from a different selection and supports isolated leaves", () => {
    expect(traceSnapshot("quality").tests).toEqual(["qualityTest"]);
    expect(traceSnapshot("quality").direct).toEqual(["documents", "qualityTest"]);
    expect(traceSnapshot("inspect").dependents).toEqual([]);
    expect(traceSnapshot("publisher").direct).toEqual(["inspect"]);
    expect(
      traceSnapshot(
        "publisher",
        edges.map((e) => ({ ...e, inferred: e.from === "inspect" })),
      ).inferred,
    ).toEqual(["inspect"]);
  });
  it("keeps the shortest path through repeated nodes and cycles", () => {
    const result = traceSnapshot("network", [
      ...edges,
      { from: "documents", to: "network", type: "Import", line: 1, reason: "Shortcut" },
      { from: "network", to: "documents", type: "Import", line: 1, reason: "Cycle" },
    ]);
    expect(result.direct).toContain("documents");
    expect(result.indirect).not.toContain("documents");
    expect(result.dependents).not.toContain("network");
    expect(result.distance.get("publisher")).toBe(2);
  });
  it("has a source line and both visual paths for each relationship", () => {
    for (const edge of edges) {
      expect(components[edge.from].code).toContain("// L" + edge.line + " · " + edge.reason);
      for (const paths of [widePaths, narrowPaths])
        expect(paths[edge.from + "-" + edge.to]).toMatch(/^M/);
    }
  });
});
