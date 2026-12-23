import { it, expect } from "vitest";
import { A, B } from "@/analysis/sample/repository";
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
