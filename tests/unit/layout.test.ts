import { it, expect } from "vitest";
import { A, B } from "../fixtures/legacy/sample/repository";
import { arrange } from "@/features/workspace/layout";
it("packs every island without colliding with another node in either orientation", () => {
  for (const s of [A, B])
    for (const horizontal of [false, true]) {
      const ids = s.nodes.map((n) => n.id);
      const points = Object.values(arrange(ids, s.links, horizontal));
      expect(points).toHaveLength(ids.length);
      expect(
        points.every((p, i) =>
          points
            .slice(i + 1)
            .every((q) => Math.abs(p.x - q.x) >= 236 || Math.abs(p.y - q.y) >= 64),
        ),
      ).toBe(true);
    }
});

it("keeps multi-rank routes away from the middle card and packs 300 disconnected files", () => {
  for (const horizontal of [true, false]) {
    const routes: Record<string, { x: number; y: number }[]> = {};
    const pos = arrange(
      ["a", "b", "c"],
      [
        { from: "a", to: "b" },
        { from: "b", to: "c" },
        { from: "a", to: "c" },
      ],
      horizontal,
      true,
      routes,
    );
    const middle = pos.b!;
    expect(routes["a-c"]!.length).toBeGreaterThan(1);
    for (const point of routes["a-c"]!)
      expect(
        point.x < middle.x ||
          point.x > middle.x + 236 ||
          point.y < middle.y ||
          point.y > middle.y + 64,
      ).toBe(true);
    const isolated = Object.values(
      arrange(
        Array.from({ length: 300 }, (_, i) => "n" + i),
        [],
        horizontal,
        true,
      ),
    );
    expect(new Set(isolated.map((p) => p.x + "," + p.y)).size).toBe(300);
    const ratio =
      (Math.max(...isolated.map((p) => p.x)) + 236) /
      (Math.max(...isolated.map((p) => p.y)) + 64);
    expect(ratio).toBeGreaterThan(1);
    expect(ratio).toBeLessThan(2.3);
  }
});
