import { describe, expect, it } from "vitest";
import { components, edges } from "@/components/landing/sample";
import { traceSample, neighbors } from "@/components/landing/traversal";
import { widePaths, narrowPaths } from "@/components/landing/map-layout";

describe("PaperTrade preview", () => {
  it("follows incoming calls, registration and the inferred fetch without reaching sibling calls", () => {
    const result = traceSample("value");
    expect(result.direct).toEqual(["summary", "valueTest"]);
    expect(result.indirect).toEqual(["controller", "summaryTest", "route"]);
    expect(result.inferred).toEqual(["ui"]);
    expect(result.tests).toEqual(["valueTest", "summaryTest"]);
    expect(result.distance.get("ui")).toBe(4);
    expect(result.evidence.get("ui")?.inferred).toBe(true);
    expect(result.evidence.get("summary")?.line).toBe(7);
    expect(neighbors("summary")).toEqual(
      new Set(["summary", "controller", "value", "model", "summaryTest"]),
    );
  });
  it("recomputes from a different selection and supports isolated leaves", () => {
    expect(traceSample("auth").tests).toEqual(["loginTest"]);
    expect(traceSample("auth").direct).toEqual(["controller", "loginTest"]);
    expect(traceSample("ui").dependents).toEqual([]);
    expect(traceSample("route").direct).toEqual([]);
    expect(traceSample("route").inferred).toEqual(["ui"]);
    expect(
      traceSample(
        "route",
        edges.filter((edge) => !edge.inferred),
      ).dependents,
    ).toEqual([]);
  });
  it("keeps the shortest path through repeated nodes and cycles", () => {
    const result = traceSample("value", [
      ...edges,
      { from: "controller", to: "value", line: 1, reason: "Shortcut" },
      { from: "value", to: "controller", line: 1, reason: "Cycle" },
    ]);
    expect(result.direct).toContain("controller");
    expect(result.indirect).not.toContain("controller");
    expect(result.dependents).not.toContain("value");
    expect(result.distance.get("route")).toBe(2);
  });
  it("has a source line and both visual paths for each relationship", () => {
    for (const edge of edges) {
      expect(components[edge.from].code.split("\n")[edge.line - 1]?.trim()).toBeTruthy();
      for (const paths of [widePaths, narrowPaths])
        expect(paths[edge.from + "-" + edge.to]).toMatch(/^M/);
    }
  });
});
